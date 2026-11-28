using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Infrastructure.Persistence;

/// <summary>
/// Default implementation of <see cref="ILuAppointmentBatchWriter"/> for SQL Server. Batches are applied
/// one after another: a database application lock makes a second batch wait until the first one is saved.
/// </summary>
public sealed class LuAppointmentBatchWriter : ILuAppointmentBatchWriter
{
    private readonly AppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="LuAppointmentBatchWriter"/> class.</summary>
    /// <param name="db">The database context.</param>
    public LuAppointmentBatchWriter(AppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <inheritdoc />
    public async Task UpsertAsync(IReadOnlyList<LuAppointmentUpdate> updates, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(updates);

        DateTime[] timestamps = updates.Select(update => update.Key.AppointmentUtc).Distinct().ToArray();
        await _db.Database.CreateExecutionStrategy().ExecuteAsync(
            async ct =>
            {
                // A retry must reload the rows after acquiring the transaction lock.
                _db.ChangeTracker.Clear();
                await using IDbContextTransaction transaction = await _db.Database.BeginTransactionAsync(ct);
                await _db.Database.ExecuteSqlRawAsync(
                    """
                    DECLARE @result int;
                    EXEC @result = sys.sp_getapplock
                        @Resource = N'RT-CareFlow:LU appointment batch',
                        @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 15000;
                    IF @result < 0
                        THROW 51000, 'Could not acquire the LU appointment batch lock.', 1;
                    """,
                    ct);

                List<string> registeredIds = await _db.Urychlovace.AsNoTracking()
                    .Where(machine => machine.ExternalID != null && machine.ExternalID != "")
                    .OrderBy(machine => machine.UrychlovacID)
                    .Select(machine => machine.ExternalID!)
                    .ToListAsync(ct);

                // Maps an identifier in any letter case to the spelling stored in the codebook.
                Dictionary<string, string> externalIds = registeredIds
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToDictionary(id => id, StringComparer.OrdinalIgnoreCase);

                foreach (string externalId in updates.Select(update => update.Key.MachineId))
                {
                    if (externalIds.TryAdd(externalId, externalId))
                    {
                        // An unknown machine is registered without a name; the dashboard shows it once somebody names it.
                        _db.Urychlovace.Add(new Urychlovac { ExternalID = externalId, Name = string.Empty, Aktivni = false });
                    }
                }

                Dictionary<LuAppointmentKey, LuAktivita> existing = await _db.LuAktivity
                    .Where(item => item.IsAriaFeedAppointment && timestamps.Contains(item.AppointmentDateTime))
                    .ToDictionaryAsync(
                        item => new LuAppointmentKey(item.AppointmentDateTime, item.ActivityName, item.DimPatientID, item.MachineId),
                        ct);

                foreach (LuAppointmentUpdate update in updates)
                {
                    LuAppointmentKey key = update.Key with { MachineId = externalIds[update.Key.MachineId] };
                    if (!existing.TryGetValue(key, out LuAktivita? appointment))
                    {
                        appointment = new LuAktivita
                        {
                            AppointmentDateTime = key.AppointmentUtc,
                            ActivityName = key.ActivityName,
                            DimPatientID = key.DimPatientID,
                            MachineId = key.MachineId,
                            IsAriaFeedAppointment = true,
                        };
                        _db.LuAktivity.Add(appointment);
                    }

                    appointment.AppointmentStatus = update.Status;
                }

                await _db.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
            },
            cancellationToken);
    }
}
