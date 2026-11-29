// AccessMigration — reads from a .accdb file, pushes to IRIS FHIR, populates SQLite.
//
// Apply target env (set at least one with --apply):
//   ConnectionStrings__DefaultConnection  MSSQL connection string (direct write, no FHIR needed)
//   ConnectionStrings__Sqlite             path for the target SQLite file (SQLite+FHIR mode)
//
// Required env:
//   RTCAREFLOW_ACCESS_SOURCE   path to the .accdb file
//
// Optional env (FHIR defaults match the local dev IRIS container; only used in SQLite mode):
//   Fhir__BaseUrl    http://127.0.0.1:52773/fhir/r4
//   Fhir__Dataset    rtcareflow-local
//   Fhir__Username   SuperUser
//   Fhir__Password   SYS
//
// Usage:
//   AccessMigration           # preview — print counts, write nothing
//   AccessMigration --apply   # write to MSSQL and/or SQLite+FHIR
//
// Prerequisite: Microsoft Access Database Engine 2016 Redistributable (64-bit)
//   https://www.microsoft.com/en-us/download/details.aspx?id=54920

using System.Data;
using System.Data.OleDb;
using System.Globalization;
using System.Reflection;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Infrastructure.Fhir;
using RT_CareFlow.Infrastructure.Persistence;

if (args.Length > 1 || args.Any(arg => arg != "--apply"))
{
    Console.Error.WriteLine("Usage: AccessMigration [--apply]. The default is a read-only preview.");
    return 2;
}
try
{
    var source = RequiredEnvironment("RTCAREFLOW_ACCESS_SOURCE");
    var fhirOptions = new FhirOptions
    {
        BaseUrl  = Setting("Fhir__BaseUrl",     new FhirOptions().BaseUrl),
        Dataset  = Setting("Fhir__Dataset",     new FhirOptions().Dataset),
        Username = Setting("Fhir__Username",    new FhirOptions().Username),
        Password = Setting("Fhir__Password",    new FhirOptions().Password),
    };
    var apply = args.Contains("--apply");
    var codec = new ClinicalResourceCodec(fhirOptions.Dataset);
    using var http = new HttpClient { Timeout = TimeSpan.FromMinutes(5) };
    var fhir = new FhirClient(http, fhirOptions);

    // ── Read every Access table ───────────────────────────────────────────────
    var connStr = $"Provider=Microsoft.ACE.OLEDB.12.0;Data Source={source};Persist Security Info=False;";
    using var conn = new OleDbConnection(connStr);
    await conn.OpenAsync();

    var fyzici     = ReadFyzici(conn);
    var lekari     = ReadLekari(conn);
    var uzivatele  = fyzici.Concat(lekari).OrderBy(u => u.UzivatelID).ToList();
    var lokality   = ReadLokality(conn);
    var techniky   = ReadTechniky(conn);
    var urychlovace = ReadUrychlovace(conn);
    var pacienti   = ReadPacienti(conn);
    var serie      = ReadSerie(conn);
    var kurzy      = ReadKurzy(conn);
    conn.Close();

    // ── Report source counts ─────────────────────────────────────────────────
    Console.WriteLine($"Access source: {fyzici.Count} fyzici, {lekari.Count} lekari" +
        $" → {uzivatele.Count} uzivatele");
    Console.WriteLine($"Access source: {lokality.Count} lokality, {techniky.Count} techniky," +
        $" {urychlovace.Count} urychlovace");
    Console.WriteLine($"Access source: {pacienti.Count} pacienti, {serie.Count} serie," +
        $" {kurzy.Count} kurzy");

    // ── Encode FHIR resources ────────────────────────────────────────────────
    var mssqlConnStr = Setting("ConnectionStrings__DefaultConnection", null);
    FhirChange[] pending = [];
    if (string.IsNullOrEmpty(mssqlConnStr))
    {
        var parentBySeries = serie.ToDictionary(s => s.SerieID, s => s.PacientID);
        var fhirResources = pacienti.Cast<object>().Concat(serie).Concat(kurzy)
            .Select(entity => new FhirChange("PUT", codec.Endpoint(entity), codec.Encode(entity,
                entity is Kurz course ? parentBySeries[course.SerieID] : null))).ToArray();
        var existing = await ReadDataset(fhir, codec);
        pending = fhirResources.Where(r => !existing.ContainsKey(r.Endpoint)).ToArray();
        var conflicts = fhirResources.Count(r => existing.TryGetValue(r.Endpoint, out var res)
            && !FhirClient.HasSameContent(res, r.Resource!));
        Console.WriteLine($"FHIR dataset {codec.Dataset}: {fhirResources.Length} source resources," +
            $" {pending.Length} missing, {conflicts} existing differences.");
    }
    if (!apply)
        return 0;

    // ── Write to MSSQL ───────────────────────────────────────────────────────────
    var sqlitePath = Setting("ConnectionStrings__Sqlite", null);
    if (string.IsNullOrEmpty(mssqlConnStr) && string.IsNullOrEmpty(sqlitePath))
        throw new InvalidOperationException(
            "Set ConnectionStrings__DefaultConnection (MSSQL) or ConnectionStrings__Sqlite (SQLite+FHIR) before running with --apply.");
    if (!string.IsNullOrEmpty(mssqlConnStr))
    {
        var mssqlDbOptions = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer(mssqlConnStr, sql => sql.EnableRetryOnFailure(3))
            .Options;
        await using var mssqlDb = new AppDbContext(mssqlDbOptions, new HttpContextAccessor());
        await mssqlDb.Database.EnsureCreatedAsync();
        var mssqlWritten = 0;
        foreach (var entity in uzivatele.Cast<object>()
            .Concat(lokality).Concat(techniky).Concat(urychlovace).Concat(pacienti))
        {
            var entityType = entity.GetType();
            var entityModel = mssqlDb.Model.FindEntityType(entityType)!;
            var key = entityModel.FindPrimaryKey()!.Properties
                .Select(p => p.GetGetter().GetClrValue(entity)).ToArray();
            if (await mssqlDb.FindAsync(entityType, key) is null) { mssqlDb.Add(entity); mssqlWritten++; }
        }
        await mssqlDb.SaveChangesAsync();
        foreach (var entity in serie)
        {
            if (await mssqlDb.FindAsync(typeof(Serie), entity.SerieID) is null)
            { mssqlDb.Add(entity); mssqlWritten++; }
        }
        await mssqlDb.SaveChangesAsync();
        foreach (var entity in kurzy)
        {
            if (await mssqlDb.FindAsync(typeof(Kurz), entity.KurzID) is null)
            { mssqlDb.Add(entity); mssqlWritten++; }
        }
        await mssqlDb.SaveChangesAsync();
        Console.WriteLine($"MSSQL: wrote {mssqlWritten} new rows.");
    }
    if (string.IsNullOrEmpty(sqlitePath))
    {
        Console.WriteLine("Done.");
        return 0;
    }

    // ── Initialise target SQLite ─────────────────────────────────────────────
    var sqliteConnStr = new SqliteConnectionStringBuilder(sqlitePath) { ForeignKeys = true }.ToString();
    var dbOptions = new DbContextOptionsBuilder<AppDbContext>().UseSqlite(sqliteConnStr).Options;
    await using var db = new AppDbContext(dbOptions, new HttpContextAccessor());
    await SqliteDatabaseSchema.EnsureAsync(db);
    await db.Database.ExecuteSqlRawAsync("""
        CREATE TABLE IF NOT EXISTS AccessMigrationRecord
            (Dataset TEXT NOT NULL, Endpoint TEXT NOT NULL, PRIMARY KEY (Dataset, Endpoint));
        CREATE TABLE IF NOT EXISTS FhirDataset
            (Id INTEGER NOT NULL PRIMARY KEY CHECK (Id = 1), Name TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS FhirRecordVersion
            (Endpoint TEXT NOT NULL PRIMARY KEY, Version TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS FhirWriteJournal
            (Id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, Changes TEXT NOT NULL, Failure TEXT NULL);
        """);
    await db.Database.ExecuteSqlInterpolatedAsync(
        $"INSERT OR IGNORE INTO FhirDataset (Id, Name) VALUES (1, {codec.Dataset});");
    if (await db.Database.SqlQuery<string>(
            $"SELECT Name AS Value FROM FhirDataset WHERE Id = 1").SingleAsync() != codec.Dataset)
        throw new InvalidOperationException("The SQLite file belongs to a different FHIR dataset.");

    var alreadyImported = (await db.Database.SqlQuery<string>(
        $"SELECT Endpoint AS Value FROM AccessMigrationRecord WHERE Dataset = {codec.Dataset}")
        .ToListAsync()).ToHashSet(StringComparer.Ordinal);

    // ── Write codebook entities directly to SQLite ───────────────────────────
    var written = 0;
    await using (var tx = await db.Database.BeginTransactionAsync())
    {
        foreach (var entity in uzivatele.Cast<object>()
            .Concat(lokality).Concat(techniky).Concat(urychlovace))
        {
            var entityType = entity.GetType();
            var entityModel = db.Model.FindEntityType(entityType)!;
            var key = entityModel.FindPrimaryKey()!.Properties
                .Select(p => p.GetGetter().GetClrValue(entity)).ToArray();
            if (await db.FindAsync(entityType, key) is null) { db.Add(entity); written++; }
        }
        await db.SaveChangesAsync();
        await tx.CommitAsync();
    }
    Console.WriteLine($"SQLite codebooks: wrote {written} new rows.");

    // ── Push missing clinical resources to FHIR ──────────────────────────────
    var toImport = pending.Where(r => !alreadyImported.Contains(r.Endpoint)).ToArray();
    var pushed = 0;
    foreach (var group in toImport.Chunk(100))
    {
        await fhir.ApplyAsync(group, CancellationToken.None);
        pushed += group.Length;
        Console.WriteLine($"Published {group.Length} {group[0].Endpoint.Split('/')[0]} resource(s).");
    }

    // ── Pull FHIR snapshot into SQLite ───────────────────────────────────────
    var snapshot = await ReadDataset(fhir, codec);
    var clinicalRows = 0;
    await using (var tx = await db.Database.BeginTransactionAsync())
    {
        foreach (var (endpoint, resource) in snapshot)
        {
            var decoded = codec.Decode(resource);
            var entityType = decoded.GetType();
            var entityModel = db.Model.FindEntityType(entityType)!;
            var key = entityModel.FindPrimaryKey()!.Properties
                .Select(p => p.GetGetter().GetClrValue(decoded)).ToArray();
            if (await db.FindAsync(entityType, key) is null) { db.Add(decoded); clinicalRows++; }
        }
        await db.SaveChangesAsync();
        foreach (var endpoint in snapshot.Keys)
            await db.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT OR IGNORE INTO AccessMigrationRecord (Dataset, Endpoint) VALUES ({codec.Dataset}, {endpoint});");
        await tx.CommitAsync();
    }
    Console.WriteLine($"SQLite clinical: wrote {clinicalRows} new rows from FHIR snapshot.");
    Console.WriteLine($"Done. Pushed {pushed} new FHIR resource(s).");
    return 0;
}
catch (Exception error)
{
    Console.Error.WriteLine(error.Message);
    return 1;
}

// ── Access readers ────────────────────────────────────────────────────────────

static List<Uzivatel> ReadFyzici(OleDbConnection conn)
{
    var list = new List<Uzivatel>();
    using var cmd = new OleDbCommand("SELECT * FROM Fyzik ORDER BY FyzikID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var entity = new Uzivatel
        {
            UzivatelID = r.GetInt32(r.GetOrdinal("FyzikID")) + 1000,
            LastName  = r.GetString(r.GetOrdinal("Prijmeni")),
            FirstName = r.GetString(r.GetOrdinal("Jmeno")),
            Role      = UzivatelRole.Fyzik,
            Aktivni   = GetBool(r, "Aktivni", true),
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

static List<Uzivatel> ReadLekari(OleDbConnection conn)
{
    var list = new List<Uzivatel>();
    using var cmd = new OleDbCommand("SELECT * FROM Lekar ORDER BY LekarID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var entity = new Uzivatel
        {
            UzivatelID = r.GetInt32(r.GetOrdinal("LekarID")) + 2000,
            LastName  = r.GetString(r.GetOrdinal("Prijmeni")),
            FirstName = r.GetString(r.GetOrdinal("Jmeno")),
            Role      = UzivatelRole.Lekar,
            Aktivni   = GetBool(r, "Aktivni", true),
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

static List<Lokalita> ReadLokality(OleDbConnection conn)
{
    var list = new List<Lokalita>();
    using var cmd = new OleDbCommand("SELECT * FROM Lokalita ORDER BY LokalitaID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var entity = new Lokalita
        {
            LokalitaID = r.GetInt32(r.GetOrdinal("LokalitaID")),
            Name       = r.GetString(r.GetOrdinal("Nazev")),
            Note       = GetString(r, "Poznamka"),
            Aktivni    = GetBool(r, "Aktivni", true),
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

static List<Technika> ReadTechniky(OleDbConnection conn)
{
    var list = new List<Technika>();
    using var cmd = new OleDbCommand("SELECT * FROM Technika ORDER BY TechnikaID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var entity = new Technika
        {
            TechnikaID           = r.GetInt32(r.GetOrdinal("TechnikaID")),
            Name                 = r.GetString(r.GetOrdinal("Nazev")),
            Note                 = GetString(r, "Poznamka"),
            PlanningDays         = GetNullableInt(r, "PocetDnuPlanovani"),
            Aktivni              = GetBool(r, "Aktivni", true),
            RequiresVerification = GetBool(r, "VyzadujeOvereni", false),
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

static List<Urychlovac> ReadUrychlovace(OleDbConnection conn)
{
    var list = new List<Urychlovac>();
    using var cmd = new OleDbCommand("SELECT * FROM Urychlovac ORDER BY UrychlovacID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var entity = new Urychlovac
        {
            UrychlovacID = r.GetInt32(r.GetOrdinal("UrychlovacID")),
            Name         = r.GetString(r.GetOrdinal("Nazev")),
            Note         = GetString(r, "Poznamka"),
            Aktivni      = GetBool(r, "Aktivni", true),
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

static List<Pacient> ReadPacienti(OleDbConnection conn)
{
    var list = new List<Pacient>();
    using var cmd = new OleDbCommand("SELECT * FROM Pacient ORDER BY PacientID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var entity = new Pacient
        {
            PacientID  = r.GetInt32(r.GetOrdinal("PacientID")),
            RodneCislo = r.GetString(r.GetOrdinal("RodneCislo")).Trim(),
            LastName   = r.GetString(r.GetOrdinal("Prijmeni")),
            FirstName  = r.GetString(r.GetOrdinal("Jmeno")),
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

static List<Serie> ReadSerie(OleDbConnection conn)
{
    var list = new List<Serie>();
    using var cmd = new OleDbCommand("SELECT * FROM Serie ORDER BY SerieID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var fyzikStazeni  = GetNullableInt(r, "FyzikStazeniID");
        var lekarKonturace = GetNullableInt(r, "LekarKonturaceID");
        var fyzikPlanovani = GetNullableInt(r, "FyzikPlanovaniID");
        var entity = new Serie
        {
            SerieID   = r.GetInt32(r.GetOrdinal("SerieID")),
            PacientID = r.GetInt32(r.GetOrdinal("PacientID")),
            Name      = r.GetString(r.GetOrdinal("Nazev")),
            // OVSDatum in the old schema is the CT simulation date.
            CtSimDatum           = GetNullableDate(r, "OVSDatum"),
            StazeniUzivatelID    = fyzikStazeni.HasValue ? fyzikStazeni + 1000 : null,
            StazenoDatumCas      = GetNullableDateTime(r, "StazenoDatumCas"),
            KonturaceUzivatelID  = lekarKonturace.HasValue ? lekarKonturace + 2000 : null,
            KonturaceDatumCas    = GetNullableDateTime(r, "KonturaceDatumCas"),
            ZahajeniDatum        = GetNullableDate(r, "ZahajeniDatum"),
            ZakresleniDatum      = GetNullableDate(r, "ZakresleniDatum"),
            PlanovaniUzivatelID  = fyzikPlanovani.HasValue ? fyzikPlanovani + 1000 : null,
            PlanovaniDatumCas    = GetNullableDateTime(r, "PlanovaniDatumCas"),
            Archivovano          = GetBool(r, "Archivovano", false),
            Odstraneno           = GetBool(r, "Odstraneno", false),
            Note                 = GetString(r, "Poznamka"),
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

static List<Kurz> ReadKurzy(OleDbConnection conn)
{
    var list = new List<Kurz>();
    using var cmd = new OleDbCommand("SELECT * FROM Kurz ORDER BY KurzID", conn);
    using var r = cmd.ExecuteReader();
    while (r.Read())
    {
        var entity = new Kurz
        {
            KurzID      = r.GetInt32(r.GetOrdinal("KurzID")),
            SerieID     = r.GetInt32(r.GetOrdinal("SerieID")),
            Name        = r.GetString(r.GetOrdinal("Nazev")),
            LokalitaID  = GetNullableInt(r, "LokalitaID"),
            TechnikaID  = GetNullableInt(r, "TechnikaID"),
            UrychlovacID = GetNullableInt(r, "UrychlovacID"),
            Naplanovano = GetBool(r, "Naplanovano", false),
            Overeno     = GetBool(r, "Overeno", false),
            Aktivni     = GetBool(r, "Aktivni", true),
            // PocetFrakci not in the original Access schema — stays null.
        };
        SetAuditCreated(entity, GetDateTime(r, "VytvorenoDatumCas"));
        list.Add(entity);
    }
    return list;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

static void SetAuditCreated(AuditableEntity entity, DateTime createdAt)
{
    var t = typeof(AuditableEntity);
    t.GetProperty(nameof(AuditableEntity.VytvorenoKym))!
        .GetSetMethod(nonPublic: true)!.Invoke(entity, ["ACCESS"]);
    t.GetProperty(nameof(AuditableEntity.VytvorenoDatumCas))!
        .GetSetMethod(nonPublic: true)!.Invoke(entity, [createdAt]);
}

static int? Ordinal(OleDbDataReader r, string column)
{
    try { return r.GetOrdinal(column); }
    catch (IndexOutOfRangeException) { return null; }
}

static bool GetBool(OleDbDataReader r, string column, bool fallback)
{
    var ord = Ordinal(r, column);
    return ord is null || r.IsDBNull(ord.Value) ? fallback : r.GetBoolean(ord.Value);
}

static string? GetString(OleDbDataReader r, string column)
{
    var ord = Ordinal(r, column);
    return ord is null || r.IsDBNull(ord.Value) ? null : r.GetString(ord.Value);
}

static int? GetNullableInt(OleDbDataReader r, string column)
{
    var ord = Ordinal(r, column);
    return ord is null || r.IsDBNull(ord.Value) ? null : r.GetInt32(ord.Value);
}

static DateTime GetDateTime(OleDbDataReader r, string column)
{
    var ord = Ordinal(r, column);
    if (ord is null || r.IsDBNull(ord.Value))
        return new DateTime(2000, 1, 1, 0, 0, 0, DateTimeKind.Utc);
    var value = r.GetDateTime(ord.Value);
    return value.Kind == DateTimeKind.Unspecified
        ? DateTime.SpecifyKind(value, DateTimeKind.Utc) : value.ToUniversalTime();
}

static DateTime? GetNullableDateTime(OleDbDataReader r, string column)
{
    var ord = Ordinal(r, column);
    if (ord is null || r.IsDBNull(ord.Value)) return null;
    var value = r.GetDateTime(ord.Value);
    return value.Kind == DateTimeKind.Unspecified
        ? DateTime.SpecifyKind(value, DateTimeKind.Utc) : value.ToUniversalTime();
}

static DateOnly? GetNullableDate(OleDbDataReader r, string column)
{
    var ord = Ordinal(r, column);
    if (ord is null || r.IsDBNull(ord.Value)) return null;
    var value = r.GetDateTime(ord.Value);
    return DateOnly.FromDateTime(value);
}

static async Task<Dictionary<string, System.Text.Json.Nodes.JsonObject>> ReadDataset(
    FhirClient fhir, ClinicalResourceCodec codec)
{
    var result = new Dictionary<string, System.Text.Json.Nodes.JsonObject>(StringComparer.Ordinal);
    foreach (var type in ClinicalResourceCodec.ResourceTypes)
        foreach (var resource in await fhir.SearchAsync(type, codec.Dataset, CancellationToken.None))
            result[$"{type}/{resource["id"]!.GetValue<string>()}"] = resource;
    return result;
}

static string Setting(string key, string fallback) =>
    Environment.GetEnvironmentVariable(key) ?? fallback;

static string RequiredEnvironment(string key) =>
    Environment.GetEnvironmentVariable(key) is { Length: > 0 } value
        ? value
        : throw new InvalidOperationException($"Set {key} before running the migration.");
