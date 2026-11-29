using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Infrastructure.Persistence;

public sealed class LuAppointmentBatchWriter(AppDbContext db) : ILuAppointmentBatchWriter
{
    public async Task UpsertAsync(IReadOnlyList<LuAppointmentUpdate> updates, CancellationToken ct)
    {
        var timestamps = updates.Select(update => update.Key.AppointmentUtc).Distinct().ToArray();
        var strategy = db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async cancellationToken =>
        {
            // A retry must reload the rows after acquiring the transaction lock.
            db.ChangeTracker.Clear();
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            // SQLite already reserves the write lock before querying the existing appointments.
            if (db.Database.IsSqlServer())
            {
                await db.Database.ExecuteSqlRawAsync("""
                    DECLARE @result int;
                    EXEC @result = sys.sp_getapplock
                        @Resource = N'RT-CareFlow:LU appointment batch',
                        @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 15000;
                    IF @result < 0
                        THROW 51000, 'Could not acquire the LU appointment batch lock.', 1;
                    """, cancellationToken);
            }

            var registeredIds = await db.Urychlovace.AsNoTracking()
                .Where(machine => machine.ExternalID != null && machine.ExternalID != "")
                .OrderBy(machine => machine.UrychlovacID)
                .Select(machine => machine.ExternalID!)
                .ToListAsync(cancellationToken);
            var externalIds = registeredIds.Distinct(StringComparer.OrdinalIgnoreCase)
                .ToDictionary(id => id, StringComparer.OrdinalIgnoreCase);

            foreach (var externalId in updates.Select(update => update.Key.MachineId))
            {
                if (externalIds.TryAdd(externalId, externalId))
                    db.Urychlovace.Add(new Urychlovac { ExternalID = externalId, Name = "", Aktivni = false });
            }

            var existing = await db.LuAktivity
                .Where(item => item.IsAriaFeedAppointment && timestamps.Contains(item.AppointmentDateTime))
                .ToDictionaryAsync(item => new LuAppointmentKey(
                    item.AppointmentDateTime, item.ActivityName, item.DimPatientID, item.MachineId),
                    cancellationToken);

            foreach (var update in updates)
            {
                var key = update.Key with { MachineId = externalIds[update.Key.MachineId] };
                if (!existing.TryGetValue(key, out var appointment))
                {
                    appointment = new LuAktivita
                    {
                        AppointmentDateTime = key.AppointmentUtc,
                        ActivityName = key.ActivityName,
                        DimPatientID = key.DimPatientID,
                        MachineId = key.MachineId,
                        IsAriaFeedAppointment = true
                    };
                    db.LuAktivity.Add(appointment);
                }

                appointment.AppointmentStatus = update.Status;
            }

            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }, ct);
        await db.FlushClinicalAsync(ct);
    }
}
