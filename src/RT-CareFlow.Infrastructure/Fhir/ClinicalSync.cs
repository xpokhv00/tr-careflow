using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Fhir;

public sealed class ClinicalSync(FhirClient client, ClinicalResourceCodec codec, string connectionString)
{
    private readonly SemaphoreSlim _syncGate = new(1);
    private readonly SemaphoreSlim _requestGate = new(1);

    public async Task RunRequestAsync(Func<Task> request, CancellationToken ct)
    {
        await _requestGate.WaitAsync(ct);
        try
        {
            await RefreshAsync(ct);
            await request();
        }
        finally
        {
            _requestGate.Release();
        }
    }

    public async Task InitializeAsync(CancellationToken ct = default)
    {
        await using var db = CreateDb();
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS FhirRecordVersion (Endpoint TEXT NOT NULL PRIMARY KEY, Version TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS FhirWriteJournal (Id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, Changes TEXT NOT NULL, Failure TEXT NULL);
            CREATE TABLE IF NOT EXISTS FhirDataset (Id INTEGER NOT NULL PRIMARY KEY CHECK (Id = 1), Name TEXT NOT NULL);
            """, ct);
        await db.Database.ExecuteSqlInterpolatedAsync($"INSERT OR IGNORE INTO FhirDataset (Id, Name) VALUES (1, {codec.Dataset});", ct);
        var actual = await db.Database.SqlQuery<string>($"SELECT Name AS Value FROM FhirDataset WHERE Id = 1").SingleAsync(ct);
        if (actual != codec.Dataset)
            throw new InvalidOperationException("The SQLite file belongs to a different FHIR dataset.");
        await RefreshAsync(ct);
    }

    internal List<ClinicalMutation> Capture(AppDbContext db) => db.ChangeTracker.Entries()
        .Where(entry => codec.Handles(entry.Metadata.ClrType) &&
            entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
        .Select(entry => new ClinicalMutation(entry.Entity, entry.State))
        .ToList();

    internal async Task StageAsync(AppDbContext db, IReadOnlyList<ClinicalMutation> mutations,
        IReadOnlyList<ImportZaznam> imports, IReadOnlyList<OutboxZaznam> notifications, CancellationToken ct)
    {
        if (mutations.Count == 0)
            return;
        var ordered = mutations.OrderBy(mutation =>
        {
            var type = codec.Endpoint(mutation.Entity).Split('/')[0];
            var index = Array.IndexOf(ClinicalResourceCodec.ResourceTypes.ToArray(), type);
            return mutation.State == EntityState.Deleted ? 10 - index : index;
        });
        var changes = new List<FhirChange>(mutations.Count);
        foreach (var mutation in ordered)
        {
            var endpoint = codec.Endpoint(mutation.Entity);
            var version = await db.FhirRecordVersions.FindAsync([endpoint], ct);
            if (version is null && mutation.State != EntityState.Added)
                throw new ClinicalConflictException("Refresh the record before trying this edit again.");
            if (version is null)
                db.FhirRecordVersions.Add(new FhirRecordVersion { Endpoint = endpoint, Version = "" });
            if (mutation.State == EntityState.Deleted)
            {
                changes.Add(new FhirChange("DELETE", endpoint, null, version?.Version));
                continue;
            }
            int? patientId = null;
            if (mutation.Entity is Kurz course)
            {
                var series = await db.Serie.FindAsync([course.SerieID], ct);
                patientId = series?.PacientID ?? throw new InvalidOperationException("Course has no series.");
            }
            changes.Add(new FhirChange("PUT", endpoint, codec.Encode(mutation.Entity, patientId), version?.Version));
        }
        if (imports.Count != 0)
        {
            var course = (Kurz)mutations.Single(mutation => mutation.State == EntityState.Added && mutation.Entity is Kurz).Entity;
            var series = await db.Serie.FindAsync([course.SerieID], ct)
                ?? throw new InvalidOperationException("Imported course has no series.");
            foreach (var import in imports)
            {
                import.PacientID = series.PacientID;
                import.SerieID = series.SerieID;
            }
        }
        var pendingNotifications = notifications.Select(notification =>
        {
            var seriesId = notification.Serie.SerieID;
            var evt = JsonSerializer.Deserialize<WorkflowStepAssignedEvent>(notification.Payload)!;
            return new PendingNotification(notification.Action, seriesId, notification.UzivatelID,
                notification.DatumCas, JsonSerializer.Serialize(evt with { SerieID = seriesId }));
        }).ToArray();
        var pending = new PendingClinicalWrite(changes, imports.Select(item => item.ImportZaznamID).ToArray(), pendingNotifications);
        db.FhirWriteJournal.Add(new FhirJournalEntry { Changes = JsonSerializer.Serialize(pending) });
        await db.SaveProjectionAsync(ct);
    }

    public async Task FlushAsync(CancellationToken ct)
    {
        await _syncGate.WaitAsync(ct);
        try
        {
            try
            {
                await FlushCoreAsync(ct);
            }
            catch (ClinicalConflictException)
            {
                await PullCoreAsync(ct);
                throw;
            }
        }
        finally
        {
            _syncGate.Release();
        }
    }

    public async Task RefreshAsync(CancellationToken ct)
    {
        await _syncGate.WaitAsync(ct);
        try
        {
            while (true)
            {
                try
                {
                    await FlushCoreAsync(ct);
                    break;
                }
                catch (ClinicalConflictException)
                {
                    // Replay persisted the rejected journal entry and invalidated its projection.
                    // Recover the remaining entries before serving the latest FHIR snapshot.
                }
            }
            await PullCoreAsync(ct);
        }
        finally
        {
            _syncGate.Release();
        }
    }

    private async Task FlushCoreAsync(CancellationToken ct)
    {
        await using var db = CreateDb();
        var journal = await db.FhirWriteJournal.Where(entry => entry.Failure == null).OrderBy(entry => entry.Id).ToListAsync(ct);
        foreach (var entry in journal)
        {
            var pending = JsonSerializer.Deserialize<PendingClinicalWrite>(entry.Changes)!;
            var changes = pending.Changes;
            try
            {
                var writes = new List<FhirChange>(changes.Count);
                var versions = new Dictionary<string, string?>(StringComparer.Ordinal);
                foreach (var change in changes)
                {
                    var remote = await client.ReadAsync(change.Endpoint, ct);
                    var version = remote is null ? null : FhirClient.Version(remote);
                    versions.Add(change.Endpoint, version);
                    if (change.Method == "DELETE" && remote is null)
                        continue;
                    if (change.Resource is not null && ClinicalResourceCodec.MatchesMappedFields(remote, change.Resource))
                        continue;
                    if (version != (string.IsNullOrEmpty(change.Version) ? null : change.Version))
                        throw new ClinicalConflictException("This record changed in FHIR. Refresh and try again.");
                    var payload = change.Resource is not null && remote is not null
                        ? ClinicalResourceCodec.MergeMappedFields(remote, change.Resource) : change.Resource;
                    writes.Add(change with { Resource = payload, Version = version });
                }
                foreach (var change in writes)
                    versions[change.Endpoint] = null;
                foreach (var pair in await client.ApplyAsync(writes, ct))
                    versions[pair.Key] = pair.Value;
                foreach (var change in writes.Where(change => change.Method != "DELETE" && versions[change.Endpoint] is null))
                {
                    var remote = await client.ReadAsync(change.Endpoint, ct);
                    versions[change.Endpoint] = remote is null ? null : FhirClient.Version(remote);
                }
                foreach (var (endpoint, version) in versions)
                {
                    var stored = await db.FhirRecordVersions.FindAsync([endpoint], ct);
                    if (stored is not null)
                    {
                        if (version is null)
                            db.FhirRecordVersions.Remove(stored);
                        else
                            stored.Version = version;
                    }
                }
                foreach (var notification in pending.Notifications)
                    db.OutboxZaznamy.Add(new OutboxZaznam
                    {
                        Action = notification.Action, SerieID = notification.SerieId, UzivatelID = notification.UserId,
                        DatumCas = notification.CreatedAt, Payload = notification.Payload
                    });
                db.FhirWriteJournal.Remove(entry);
                await db.SaveProjectionAsync(ct);
            }
            catch (Exception error) when (error is ClinicalConflictException ||
                error is FhirRequestException { StatusCode: HttpStatusCode.PreconditionFailed or HttpStatusCode.Conflict or HttpStatusCode.BadRequest or HttpStatusCode.UnprocessableEntity })
            {
                entry.Failure = error.Message;
                foreach (var change in changes)
                {
                    var version = await db.FhirRecordVersions.FindAsync([change.Endpoint], ct);
                    if (version is not null)
                        version.Version = "";
                }
                foreach (var id in pending.ImportIds)
                {
                    if (await db.ImportZaznamy.FindAsync([id], ct) is { } import)
                    {
                        import.Stav = ImportStav.Chyba;
                        import.Vysledek = "FHIR rejected the clinical records. The import can be retried.";
                        import.PacientID = null;
                        import.SerieID = null;
                    }
                }
                await db.SaveProjectionAsync(ct);
                throw new ClinicalConflictException("FHIR rejected the change. Refresh the record before retrying.", error);
            }
        }
    }

    private async Task PullCoreAsync(CancellationToken ct)
    {
        var snapshots = new List<(string Endpoint, string Version, JsonObject Resource)>();
        foreach (var resourceType in ClinicalResourceCodec.ResourceTypes)
        {
            foreach (var resource in await client.SearchAsync(resourceType, codec.Dataset, ct))
            {
                var id = (string?)resource["id"] ?? throw new FormatException("FHIR resource has no ID.");
                var version = FhirClient.Version(resource) ?? throw new FormatException("FHIR resource has no version.");
                snapshots.Add(($"{resourceType}/{id}", version, resource));
            }
        }

        var present = snapshots.Select(snapshot => snapshot.Endpoint).ToHashSet(StringComparer.Ordinal);
        await using var db = CreateDb();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var versions = await db.FhirRecordVersions.ToDictionaryAsync(row => row.Endpoint, ct);
        foreach (var snapshot in snapshots)
        {
            versions.TryGetValue(snapshot.Endpoint, out var previous);
            if (previous?.Version == snapshot.Version)
                continue;
            var (type, id) = codec.EntityKey(snapshot.Endpoint);
            var decoded = codec.Decode(snapshot.Resource);
            var stored = await db.FindAsync(type, [id], ct);
            if (stored is null)
                db.Add(decoded);
            else
                db.Entry(stored).CurrentValues.SetValues(decoded);
            if (previous is null)
                db.FhirRecordVersions.Add(new FhirRecordVersion { Endpoint = snapshot.Endpoint, Version = snapshot.Version });
            else
                previous.Version = snapshot.Version;
        }

        foreach (var missing in versions.Values.Where(item => !present.Contains(item.Endpoint))
                     .OrderBy(item => DeletionOrder(item.Endpoint)))
        {
            var (type, id) = codec.EntityKey(missing.Endpoint);
            var stored = await db.FindAsync(type, [id], ct);
            if (stored is Serie series && await db.OutboxZaznamy.AnyAsync(item => item.SerieID == id, ct))
                series.Odstraneno = true;
            else if (stored is not null)
                db.Remove(stored);
            db.FhirRecordVersions.Remove(missing);
        }
        await db.SaveProjectionAsync(ct);
        await transaction.CommitAsync(ct);
    }

    private static int DeletionOrder(string endpoint) => endpoint.Split('/')[0] switch
    {
        "ServiceRequest" => 0,
        "CarePlan" => 1,
        "Patient" => 2,
        _ => 3
    };

    private AppDbContext CreateDb()
    {
        var sqlite = new SqliteConnectionStringBuilder(connectionString) { ForeignKeys = true }.ToString();
        var options = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(sqlite).Options;
        return new AppDbContext(options, new HttpContextAccessor());
    }
}

internal sealed record ClinicalMutation(object Entity, EntityState State);
internal sealed record PendingClinicalWrite(List<FhirChange> Changes, int[] ImportIds, PendingNotification[] Notifications);
internal sealed record PendingNotification(string Action, int SerieId, int UserId, DateTime CreatedAt, string Payload);

internal sealed class FhirRecordVersion
{
    public string Endpoint { get; set; } = "";
    public string Version { get; set; } = "";
}

internal sealed class FhirJournalEntry
{
    public long Id { get; set; }
    public string Changes { get; set; } = "";
    public string? Failure { get; set; }
}

public sealed class ClinicalConflictException(string message, Exception? innerException = null) : ClinicalStoreException(message, innerException);
