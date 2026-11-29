using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common.Exceptions;
using System.Security.Claims;

namespace RT_CareFlow.Infrastructure.Persistence;

public sealed class PatientEditLocks(AppDbContext db, IHttpContextAccessor http)
{
    private static readonly TimeSpan LeaseDuration = TimeSpan.FromSeconds(90);

    internal static async Task EnterTransactionLockAsync(AppDbContext db, int patientId, CancellationToken ct)
    {
        // SQLite begins these transactions with a database-wide write reservation.
        if (db.Database.IsSqlite())
            return;

        var resource = $"RT-CareFlow:Patient:{patientId}";
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            DECLARE @result int;
            EXEC @result = sys.sp_getapplock
                @Resource = {resource}, @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 5000;
            IF @result < 0 THROW 51001, 'Could not acquire patient transaction lock.', 1;
            """, ct);
    }

    internal static async Task AssertWritableAsync(
        AppDbContext db, int patientId, HttpContext? context, CancellationToken ct)
    {
        await EnterTransactionLockAsync(db, patientId, ct);
        var current = await db.PatientEditLeases.AsNoTracking().SingleOrDefaultAsync(x => x.PatientId == patientId, ct);
        var live = current is not null && current.ExpiresAt > DateTime.UtcNow;
        var user = context?.User.FindFirstValue(ClaimTypes.NameIdentifier);
        var headers = context?.Request.Headers;
        var supplied = headers is not null && headers.ContainsKey("X-Patient-Edit-Token");
        if (live && (!supplied || current!.UserId != user ||
            !Guid.TryParse(headers!["X-Patient-Edit-Token"].ToString(), out var token) || current.Token != token))
            throw new PatientLockedException(current!.Holder);
        if (!live && supplied)
            throw new PatientLockedException();
    }

    public async Task RenewAsync(int patientId, Guid token, bool acquire, CancellationToken ct)
    {
        var user = http.HttpContext?.User;
        var userId = user?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
            throw new ForbiddenException("Uživatel nemá platnou identitu.");
        var holder = user?.FindFirstValue("name") ?? user?.Identity?.Name ?? userId;
        var strategy = db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async cancellation =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellation);
            await EnterTransactionLockAsync(db, patientId, cancellation);
            if (!await db.Pacienti.AnyAsync(p => p.PacientID == patientId, cancellation))
                throw new KeyNotFoundException("Pacient nenalezen.");

            var current = await db.PatientEditLeases.AsNoTracking().SingleOrDefaultAsync(x => x.PatientId == patientId, cancellation);
            var now = DateTime.UtcNow;
            var live = current is not null && current.ExpiresAt > now;
            if (live && (current!.Token != token || current.UserId != userId))
                throw new PatientLockedException(current!.Holder);
            if (!live && !acquire)
                throw new PatientLockedException();

            var expiry = now + LeaseDuration;
            FormattableString upsert = db.Database.IsSqlite()
                ? (FormattableString)$"""
                    INSERT INTO PatientEditLease (PatientId, Token, UserId, Holder, ExpiresAt)
                    VALUES ({patientId}, {token}, {userId}, {holder}, {expiry})
                    ON CONFLICT (PatientId) DO UPDATE SET Token = excluded.Token, UserId = excluded.UserId,
                        Holder = excluded.Holder, ExpiresAt = excluded.ExpiresAt;
                    """
                : $"""
                    UPDATE dbo.PatientEditLease SET Token = {token}, UserId = {userId}, Holder = {holder}, ExpiresAt = {expiry}
                        WHERE PatientId = {patientId};
                    IF @@ROWCOUNT = 0
                        INSERT INTO dbo.PatientEditLease (PatientId, Token, UserId, Holder, ExpiresAt)
                        VALUES ({patientId}, {token}, {userId}, {holder}, {expiry});
                    """;
            await db.Database.ExecuteSqlInterpolatedAsync(upsert, cancellation);
            await transaction.CommitAsync(cancellation);
        }, ct);
    }

    public async Task ReleaseAsync(int patientId, Guid token, CancellationToken ct)
    {
        var userId = http.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return;
        await db.Database.CreateExecutionStrategy().ExecuteAsync(async cancellation =>
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellation);
            await EnterTransactionLockAsync(db, patientId, cancellation);
            await db.PatientEditLeases
                .Where(x => x.PatientId == patientId && x.Token == token && x.UserId == userId)
                .ExecuteDeleteAsync(cancellation);
            await transaction.CommitAsync(cancellation);
        }, ct);
    }
}

internal sealed class PatientEditLease
{
    public int PatientId { get; set; }
    public Guid Token { get; set; }
    public string UserId { get; set; } = "";
    public string Holder { get; set; } = "";
    public DateTime ExpiresAt { get; set; }
}
