using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using RT_CareFlow.Application.Common.Exceptions;

namespace RT_CareFlow.Infrastructure.Persistence;

/// <summary>
/// The edit locks of patients. A user who starts editing a patient, or a series or a course of the patient,
/// takes a lock on the patient and renews it while the editing goes on. The lock is a lease: it expires by
/// itself 90 seconds after the last renewal. While it is alive, nobody else can change the patient.
/// </summary>
/// <example>
/// <code>
/// await locks.RenewAsync(patientId, token, acquire: true, cancellationToken);   // take the lock
/// await locks.RenewAsync(patientId, token, acquire: false, cancellationToken);  // keep it alive
/// await locks.ReleaseAsync(patientId, token, cancellationToken);                // give it back
/// </code>
/// </example>
public sealed class PatientEditLocks
{
    /// <summary>The request header in which a client sends the token of the edit lock it holds.</summary>
    public const string TokenHeaderName = "X-Patient-Edit-Token";

    private const string DisplayNameClaim = "name";

    private static readonly TimeSpan s_leaseDuration = TimeSpan.FromSeconds(90);

    private readonly AppDbContext _db;
    private readonly IHttpContextAccessor _httpContextAccessor;

    /// <summary>Initializes a new instance of the <see cref="PatientEditLocks"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="httpContextAccessor">Gives access to the current HTTP request and so to the signed-in user.</param>
    public PatientEditLocks(AppDbContext db, IHttpContextAccessor httpContextAccessor)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(httpContextAccessor);

        _db = db;
        _httpContextAccessor = httpContextAccessor;
    }

    /// <summary>Takes the edit lock of a patient for the signed-in user, or prolongs the one the user holds.</summary>
    /// <param name="patientId">The identifier of the patient.</param>
    /// <param name="token">The token chosen by the client; it identifies the lock in later requests.</param>
    /// <param name="acquire">
    /// Whether a lock that does not exist or has expired may be taken. Without it only a living lock is prolonged.
    /// </param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>A task that completes when the lock is stored.</returns>
    /// <exception cref="ForbiddenException">Thrown when the request has no signed-in user.</exception>
    /// <exception cref="KeyNotFoundException">Thrown when the patient does not exist.</exception>
    /// <exception cref="PatientLockedException">
    /// Thrown when somebody else holds the lock, or when the lock has expired and <paramref name="acquire"/> is <c>false</c>.
    /// </exception>
    public async Task RenewAsync(int patientId, Guid token, bool acquire, CancellationToken cancellationToken)
    {
        ClaimsPrincipal? user = _httpContextAccessor.HttpContext?.User;
        string? userId = user?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrEmpty(userId))
        {
            throw new ForbiddenException("Uživatel nemá platnou identitu.");
        }

        string holder = user?.FindFirstValue(DisplayNameClaim) ?? user?.Identity?.Name ?? userId;
        await _db.Database.CreateExecutionStrategy().ExecuteAsync(
            async ct =>
            {
                await using IDbContextTransaction transaction = await _db.Database.BeginTransactionAsync(ct);
                await EnterTransactionLockAsync(_db, patientId, ct);
                if (!await _db.Pacienti.AnyAsync(patient => patient.PacientID == patientId, ct))
                {
                    throw new KeyNotFoundException("Pacient nenalezen.");
                }

                PatientEditLease? current = await _db.PatientEditLeases.AsNoTracking()
                    .SingleOrDefaultAsync(lease => lease.PatientId == patientId, ct);
                DateTime now = DateTime.UtcNow;
                bool isAlive = current is not null && current.ExpiresAt > now;
                if (isAlive && (current!.Token != token || current.UserId != userId))
                {
                    throw new PatientLockedException(current.Holder);
                }

                if (!isAlive && !acquire)
                {
                    throw new PatientLockedException();
                }

                DateTime expiresAt = now + s_leaseDuration;
                await _db.Database.ExecuteSqlInterpolatedAsync(
                    $"""
                    UPDATE dbo.PatientEditLease SET Token = {token}, UserId = {userId}, Holder = {holder}, ExpiresAt = {expiresAt}
                        WHERE PatientId = {patientId};
                    IF @@ROWCOUNT = 0
                        INSERT INTO dbo.PatientEditLease (PatientId, Token, UserId, Holder, ExpiresAt)
                        VALUES ({patientId}, {token}, {userId}, {holder}, {expiresAt});
                    """,
                    ct);
                await transaction.CommitAsync(ct);
            },
            cancellationToken);
    }

    /// <summary>
    /// Gives back the edit lock of a patient. Nothing happens when the signed-in user does not hold the
    /// lock with this token, or when nobody is signed in.
    /// </summary>
    /// <param name="patientId">The identifier of the patient.</param>
    /// <param name="token">The token of the lock.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>A task that completes when the lock is removed.</returns>
    public async Task ReleaseAsync(int patientId, Guid token, CancellationToken cancellationToken)
    {
        string? userId = _httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null)
        {
            return;
        }

        await _db.Database.CreateExecutionStrategy().ExecuteAsync(
            async ct =>
            {
                await using IDbContextTransaction transaction = await _db.Database.BeginTransactionAsync(ct);
                await EnterTransactionLockAsync(_db, patientId, ct);
                await _db.PatientEditLeases
                    .Where(lease => lease.PatientId == patientId && lease.Token == token && lease.UserId == userId)
                    .ExecuteDeleteAsync(ct);
                await transaction.CommitAsync(ct);
            },
            cancellationToken);
    }

    /// <summary>
    /// Makes the current database transaction the only one that works with the locks of the patient:
    /// every other transaction waits here until this one ends.
    /// </summary>
    internal static async Task EnterTransactionLockAsync(AppDbContext db, int patientId, CancellationToken cancellationToken)
    {
        // The application lock is a feature of SQL Server. Another provider (the in-memory database of the
        // tests) has no concurrent transactions to keep apart.
        if (!db.Database.IsSqlServer())
        {
            return;
        }

        string resource = $"RT-CareFlow:Patient:{patientId}";
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"""
            DECLARE @result int;
            EXEC @result = sys.sp_getapplock
                @Resource = {resource}, @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 5000;
            IF @result < 0 THROW 51001, 'Could not acquire patient transaction lock.', 1;
            """,
            cancellationToken);
    }

    /// <summary>
    /// Checks that the current request may change the patient: nobody else holds a living edit lock, and
    /// a token sent with the request belongs to a living lock of the same user.
    /// A caller without a request (a background job) passes unless somebody holds the lock.
    /// </summary>
    /// <exception cref="PatientLockedException">Thrown when the patient may not be changed.</exception>
    internal static async Task AssertWritableAsync(
        AppDbContext db, int patientId, HttpContext? context, CancellationToken cancellationToken)
    {
        await EnterTransactionLockAsync(db, patientId, cancellationToken);
        PatientEditLease? current = await db.PatientEditLeases.AsNoTracking()
            .SingleOrDefaultAsync(lease => lease.PatientId == patientId, cancellationToken);
        bool isAlive = current is not null && current.ExpiresAt > DateTime.UtcNow;
        string? userId = context?.User.FindFirstValue(ClaimTypes.NameIdentifier);
        IHeaderDictionary? headers = context?.Request.Headers;
        bool tokenSupplied = headers is not null && headers.ContainsKey(TokenHeaderName);
        if (isAlive
            && (!tokenSupplied
                || current!.UserId != userId
                || !Guid.TryParse(headers![TokenHeaderName].ToString(), out Guid token)
                || current.Token != token))
        {
            throw new PatientLockedException(current!.Holder);
        }

        if (!isAlive && tokenSupplied)
        {
            throw new PatientLockedException();
        }
    }
}

/// <summary>The edit lock a user holds on one patient; it is valid until <see cref="ExpiresAt"/>.</summary>
internal sealed class PatientEditLease
{
    /// <summary>Gets or sets the identifier of the locked patient; a patient has at most one lock.</summary>
    public int PatientId { get; set; }

    /// <summary>Gets or sets the token the client chose for the lock.</summary>
    public Guid Token { get; set; }

    /// <summary>Gets or sets the identifier of the user who holds the lock.</summary>
    public string UserId { get; set; } = string.Empty;

    /// <summary>Gets or sets the name of the user who holds the lock, as shown to the others.</summary>
    public string Holder { get; set; } = string.Empty;

    /// <summary>Gets or sets the time (UTC) when the lock expires unless it is renewed.</summary>
    public DateTime ExpiresAt { get; set; }
}
