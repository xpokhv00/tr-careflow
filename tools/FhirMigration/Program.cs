using System.Data;
using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Fhir;
using RT_CareFlow.Infrastructure.Persistence;

if (args.Length > 1 || args.Any(arg => arg != "--apply"))
{
    Console.Error.WriteLine("Usage: FhirMigration [--apply]. The default is a read-only preview.");
    return 2;
}
try
{
    var source = RequiredEnvironment("RTCAREFLOW_MIGRATION_SOURCE");
    var fhirOptions = new FhirOptions
    {
        BaseUrl = Setting("Fhir__BaseUrl", new FhirOptions().BaseUrl),
        Dataset = Setting("Fhir__Dataset", new FhirOptions().Dataset),
        Username = Setting("Fhir__Username", new FhirOptions().Username),
        Password = Setting("Fhir__Password", new FhirOptions().Password)
    };
    var apply = args.Contains("--apply");
    var codec = new ClinicalResourceCodec(fhirOptions.Dataset);
    using var http = new HttpClient { Timeout = TimeSpan.FromMinutes(5) };
    var fhir = new FhirClient(http, fhirOptions);
    var sourceOptions = new DbContextOptionsBuilder<AppDbContext>().UseSqlServer(source).Options;
    await using var schema = new AppDbContext(sourceOptions, new HttpContextAccessor());
    await using var sql = new SqlConnection(source);
    await sql.OpenAsync();

    // These are runtime records. An edit lease is tied to the original server session.
    var entityTypes = new[]
    {
        typeof(Uzivatel), typeof(Lokalita), typeof(Technika), typeof(Urychlovac),
        typeof(Pacient), typeof(Serie), typeof(Kurz), typeof(LuAktivita),
        typeof(ApiKlic), typeof(ImportDavka), typeof(ImportZaznam), typeof(OutboxZaznam)
    };
    var rows = new Dictionary<Type, List<object>>();
    await using (var readTransaction = (SqlTransaction)await sql.BeginTransactionAsync(IsolationLevel.Serializable))
    {
        foreach (var entityType in entityTypes)
        {
            var entity = schema.Model.FindEntityType(entityType)!;
            rows.Add(entityType, await ReadRows(sql, readTransaction, entity));
            Console.WriteLine($"MSSQL {entity.GetTableName()}: {rows[entityType].Count}");
        }
        await readTransaction.CommitAsync();
    }

    var parentBySeries = rows[typeof(Serie)].Cast<Serie>().ToDictionary(series => series.SerieID, series => series.PacientID);
    var fhirResources = entityTypes.Where(codec.Handles).SelectMany(entityType => rows[entityType])
        .Select(entity => new FhirChange("PUT", codec.Endpoint(entity), codec.Encode(entity,
            entity is Kurz course ? parentBySeries[course.SerieID] : null))).ToArray();
    var existing = await ReadDataset(fhir, codec);
    var incoming = fhirResources.ToDictionary(change => change.Endpoint, StringComparer.Ordinal);
    var pending = fhirResources.Where(change => !existing.ContainsKey(change.Endpoint)).ToArray();
    var conflicts = fhirResources.Count(change => existing.TryGetValue(change.Endpoint, out var resource)
        && !FhirClient.HasSameContent(resource, change.Resource!));

    Console.WriteLine($"FHIR dataset {codec.Dataset}. Source resources {fhirResources.Length}, missing {pending.Length}, existing differences {conflicts}.");
    foreach (var group in fhirResources.GroupBy(change => (string?)change.Resource!["resourceType"]))
        Console.WriteLine($"FHIR {group.Key}: {group.Count()} source resource(s)");
    if (!apply)
        return 0;

    var targetOptions = new DbContextOptionsBuilder<AppDbContext>()
        .UseSqlite(RequiredEnvironment("ConnectionStrings__Sqlite")).Options;
    await using var target = new AppDbContext(targetOptions, new HttpContextAccessor());
    await SqliteDatabaseSchema.EnsureAsync(target);
    await target.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS FhirMigrationRecord (Dataset TEXT NOT NULL, Endpoint TEXT NOT NULL, PRIMARY KEY (Dataset, Endpoint));
        CREATE TABLE IF NOT EXISTS FhirDataset (Id INTEGER NOT NULL PRIMARY KEY CHECK (Id = 1), Name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS FhirRetainedOutbox (OutboxId INTEGER NOT NULL PRIMARY KEY, Payload TEXT NOT NULL);
        """);
    await target.Database.ExecuteSqlInterpolatedAsync($"INSERT OR IGNORE INTO FhirDataset (Id, Name) VALUES (1, {codec.Dataset});");
    if (await target.Database.SqlQuery<string>($"SELECT Name AS Value FROM FhirDataset WHERE Id = 1").SingleAsync() != codec.Dataset)
        throw new InvalidOperationException("The SQLite file belongs to a different FHIR dataset.");
    var alreadyImported = (await target.Database.SqlQuery<string>(
        $"SELECT Endpoint AS Value FROM FhirMigrationRecord WHERE Dataset = {codec.Dataset}").ToListAsync())
        .ToHashSet(StringComparer.Ordinal);
    var identityConflicts = fhirResources.Count(change => existing.TryGetValue(change.Endpoint, out var resource)
        && !alreadyImported.Contains(change.Endpoint) && !SameSourceIdentity(resource, change.Resource!));
    if (identityConflicts != 0)
        throw new InvalidOperationException($"Migration stopped before writing FHIR. {identityConflicts} known resource IDs have different identities in the target dataset.");

    var protectedEndpoints = new ConcurrentDictionary<string, bool>(StringComparer.Ordinal);
    var unexpectedEndpoints = new ConcurrentBag<string>();
    await Parallel.ForEachAsync(pending, new ParallelOptions { MaxDegreeOfParallelism = 3 }, async (change, ct) =>
    {
        if (alreadyImported.Contains(change.Endpoint))
        {
            protectedEndpoints.TryAdd(change.Endpoint, true);
            return;
        }
        var state = await fhir.ReadStateAsync(change.Endpoint, ct);
        if (state.Resource is not null)
            unexpectedEndpoints.Add(change.Endpoint);
        else if (state.Deleted)
            protectedEndpoints.TryAdd(change.Endpoint, state.Deleted);
    });
    if (!unexpectedEndpoints.IsEmpty)
        throw new InvalidOperationException($"Migration stopped before writing FHIR. {unexpectedEndpoints.Count} IDs exist outside the target dataset's managed resources.");
    var toImport = pending.Where(change => !protectedEndpoints.ContainsKey(change.Endpoint)).ToArray();
    foreach (var group in toImport.Chunk(100))
    {
        await fhir.ApplyAsync(group, CancellationToken.None);
        Console.WriteLine($"Published {group.Length} {group[0].Endpoint.Split('/')[0]} or linked resource(s).");
    }
    existing = await ReadDataset(fhir, codec);
    var decoded = existing.Values.Select(codec.Decode).ToLookup(entity => entity.GetType());
    var changed = 0;
    var archived = 0;
    await using (var targetTransaction = await target.Database.BeginTransactionAsync())
    {
        foreach (var entityType in entityTypes)
        {
            var entities = codec.Handles(entityType)
                ? decoded[entityType]
                : rows[entityType];
            foreach (var entity in entities)
            {
                if (entity is OutboxZaznam delivery && await target.Serie.FindAsync(delivery.SerieID) is null)
                {
                    var payload = JsonSerializer.Serialize(delivery);
                    archived += await target.Database.ExecuteSqlInterpolatedAsync(
                        $"INSERT OR IGNORE INTO FhirRetainedOutbox (OutboxId, Payload) VALUES ({delivery.OutboxID}, {payload});");
                    continue;
                }
                var entityModel = target.Model.FindEntityType(entityType)!;
                var key = entityModel.FindPrimaryKey()!.Properties.Select(property => property.GetGetter().GetClrValue(entity)).ToArray();
                if (await target.FindAsync(entityType, key) is null)
                {
                    target.Add(entity);
                    changed++;
                }
            }
            await target.SaveChangesAsync();
        }
        foreach (var endpoint in existing.Keys.Where(incoming.ContainsKey))
            await target.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT OR IGNORE INTO FhirMigrationRecord(Dataset, Endpoint) VALUES ({codec.Dataset}, {endpoint});");
        await targetTransaction.CommitAsync();
    }
    var persisted = existing.Keys.Count(incoming.ContainsKey);
    var retainedDeletes = protectedEndpoints.Count(entry => entry.Value);
    var retainedExternal = protectedEndpoints.Count(entry => !entry.Value && !existing.ContainsKey(entry.Key));
    if (persisted + retainedDeletes + retainedExternal != fhirResources.Length)
        throw new InvalidOperationException("Migration did not reconcile all source FHIR resources.");
    Console.WriteLine($"Applied {toImport.Length} FHIR creates and {changed} SQLite inserts. Reconciled {persisted} active source resource(s), {retainedDeletes} retained FHIR deletion(s), and {retainedExternal} external record(s).");
    if (conflicts != 0)
        Console.WriteLine($"Preserved {conflicts} existing FHIR resource(s) with differences.");
    if (archived != 0)
        Console.WriteLine($"Preserved {archived} delivery record(s) for deleted series in the SQLite archive.");
    return 0;
}
catch (Exception error)
{
    Console.Error.WriteLine(error.Message);
    return 1;
}

static string Setting(string key, string fallback) => Environment.GetEnvironmentVariable(key) ?? fallback;
static string RequiredEnvironment(string key) => Environment.GetEnvironmentVariable(key) is { Length: > 0 } value
    ? value : throw new InvalidOperationException($"Set {key} before running the migration.");

static bool SameSourceIdentity(JsonObject current, JsonObject source)
{
    string? Identifier(JsonObject resource, string system) =>
        (string?)(resource["identifier"] as JsonArray)?.FirstOrDefault(item => (string?)item?["system"] == system)?["value"];

    if (Identifier(current, ClinicalResourceCodec.IdentifierSystem) != Identifier(source, ClinicalResourceCodec.IdentifierSystem))
        return false;
    return (string?)source["resourceType"] switch
    {
        "Patient" => Identifier(current, ClinicalResourceCodec.NationalIdSystem) == Identifier(source, ClinicalResourceCodec.NationalIdSystem),
        "CarePlan" => (string?)current["subject"]?["reference"] == (string?)source["subject"]?["reference"],
        "ServiceRequest" => (string?)current["subject"]?["reference"] == (string?)source["subject"]?["reference"] &&
            (string?)(current["basedOn"] as JsonArray)?.FirstOrDefault()?["reference"] ==
            (string?)(source["basedOn"] as JsonArray)?.FirstOrDefault()?["reference"],
        _ => JsonNode.DeepEquals(current["participant"], source["participant"])
    };
}

static async Task<Dictionary<string, JsonObject>> ReadDataset(FhirClient fhir, ClinicalResourceCodec codec)
{
    var result = new Dictionary<string, JsonObject>(StringComparer.Ordinal);
    foreach (var type in ClinicalResourceCodec.ResourceTypes)
        foreach (var resource in await fhir.SearchAsync(type, codec.Dataset, CancellationToken.None))
            result.Add($"{type}/{resource["id"]!.GetValue<string>()}", resource);
    return result;
}

static async Task<List<object>> ReadRows(SqlConnection source, SqlTransaction transaction, IEntityType entity)
{
    var table = entity.GetTableName()!;
    var schema = entity.GetSchema() ?? "dbo";
    var store = StoreObjectIdentifier.Table(table, entity.GetSchema());
    var keyName = entity.FindPrimaryKey()!.Properties.Single().GetColumnName(store)!;
    using var select = new SqlCommand($"SELECT * FROM [{schema}].[{table}] ORDER BY [{keyName}]", source, transaction);
    await using var reader = await select.ExecuteReaderAsync();
    var columns = Enumerable.Range(0, reader.FieldCount)
        .ToDictionary(reader.GetName, ordinal => ordinal, StringComparer.OrdinalIgnoreCase);
    var properties = entity.GetProperties()
        .Select(property => (Property: property, Column: property.GetColumnName(store)))
        .Where(info => info.Column is not null && columns.ContainsKey(info.Column))
        .Select(info => (info.Property, Ordinal: columns[info.Column!]))
        .ToArray();
    var rows = new List<object>();
    while (await reader.ReadAsync())
    {
        var row = Activator.CreateInstance(entity.ClrType)!;
        foreach (var (property, ordinal) in properties)
        {
            if (reader.IsDBNull(ordinal))
                continue;
            var value = reader.GetValue(ordinal);
            var type = Nullable.GetUnderlyingType(property.ClrType) ?? property.ClrType;
            if (type.IsEnum)
                value = Enum.Parse(type, (string)value, ignoreCase: true);
            else if (type == typeof(DateOnly) && value is DateTime date)
                value = DateOnly.FromDateTime(date);
            else if (!type.IsInstanceOfType(value))
                value = Convert.ChangeType(value, type, CultureInfo.InvariantCulture);
            var clrProperty = property.PropertyInfo;
            var setter = clrProperty?.GetSetMethod(nonPublic: true)
                ?? clrProperty?.DeclaringType?.GetProperty(clrProperty.Name)?.GetSetMethod(nonPublic: true);
            if (setter is not null)
                setter.Invoke(row, [value]);
            else if (property.FieldInfo is { } field)
                field.SetValue(row, value);
            else
                throw new InvalidOperationException($"No CLR setter for {entity.ClrType.Name}.{property.Name}.");
        }
        rows.Add(row);
    }
    return rows;
}
