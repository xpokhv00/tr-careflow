using System.Text;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reporting;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.LegacyMigration.Reading.SqlScripts;

/// <summary>
/// Reads the SQL scripts exported from the legacy system: INSERT statements for the tables
/// <c>Urychlovac</c>, <c>Technika</c>, <c>Lokalita</c>, <c>Fyzik</c>, <c>Lekar</c>, <c>Pacient</c>,
/// <c>Serie</c> and <c>Kurz</c>. The scripts are parsed, never executed.
/// </summary>
/// <example>
/// <code>
/// var reader = new SqlScriptLegacyDatasetReader();
/// var files = new[] { new LegacySourceFile("pacienti.sql", bytes) };
/// LegacyReadResult result = await reader.ReadAsync(files, CancellationToken.None);
/// </code>
/// </example>
public sealed class SqlScriptLegacyDatasetReader : ILegacyDatasetReader
{
    private const string AcceleratorTable = "Urychlovac";
    private const string TechniqueTable = "Technika";
    private const string LocationTable = "Lokalita";
    private const string PhysicistTable = "Fyzik";
    private const string DoctorTable = "Lekar";
    private const string PatientTable = "Pacient";
    private const string SeriesTable = "Serie";
    private const string CourseTable = "Kurz";

    private static readonly string[] s_knownTables =
    [
        AcceleratorTable, TechniqueTable, LocationTable, PhysicistTable, DoctorTable, PatientTable, SeriesTable, CourseTable,
    ];

    private static readonly string[] s_extensions = [".sql", ".txt"];

    private static readonly UTF8Encoding s_strictUtf8 = new(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true);

    /// <inheritdoc />
    public LegacySourceFormat Format => LegacySourceFormat.SqlScripts;

    /// <inheritdoc />
    public bool CanRead(IReadOnlyList<LegacySourceFile> files)
    {
        ArgumentNullException.ThrowIfNull(files);
        return files.Count > 0 && files.All(file => s_extensions.Contains(file.Extension, StringComparer.Ordinal));
    }

    /// <inheritdoc />
    public Task<LegacyReadResult> ReadAsync(IReadOnlyList<LegacySourceFile> files, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(files);

        var issues = new List<LegacyMigrationIssue>();
        var tables = new Dictionary<string, List<LegacyRecord>>(StringComparer.OrdinalIgnoreCase);
        foreach (LegacySourceFile file in files)
        {
            cancellationToken.ThrowIfCancellationRequested();
            foreach (SqlInsertStatement statement in ParseFile(file))
            {
                Collect(statement, file, tables, issues);
            }
        }

        if (tables.Count == 0)
        {
            throw new LegacyDataException(
                $"Skripty neobsahují žádná data pro tabulky {string.Join(", ", s_knownTables)}.");
        }

        var dataset = new LegacyDataset(
            LegacyRecordMapping.MapAll(Rows(tables, AcceleratorTable), "UrychlovacID", LegacyEntityType.Urychlovac, issues, MapCodebookItem),
            LegacyRecordMapping.MapAll(Rows(tables, TechniqueTable), "TechnikaID", LegacyEntityType.Technika, issues, MapTechnique),
            LegacyRecordMapping.MapAll(Rows(tables, LocationTable), "LokalitaID", LegacyEntityType.Lokalita, issues, MapCodebookItem),
            LegacyRecordMapping.MapAll(Rows(tables, PhysicistTable), "FyzikID", LegacyEntityType.Uzivatel, issues, MapStaffMember),
            LegacyRecordMapping.MapAll(Rows(tables, DoctorTable), "LekarID", LegacyEntityType.Uzivatel, issues, MapStaffMember),
            LegacyRecordMapping.MapAll(Rows(tables, PatientTable), "PacientID", LegacyEntityType.Pacient, issues, MapPatient),
            LegacyRecordMapping.MapAll(Rows(tables, SeriesTable), "SerieID", LegacyEntityType.Serie, issues, MapSeries),
            LegacyRecordMapping.MapAll(Rows(tables, CourseTable), "KurzID", LegacyEntityType.Kurz, issues, MapCourse));

        return Task.FromResult(new LegacyReadResult(dataset, issues));
    }

    private static IReadOnlyList<SqlInsertStatement> ParseFile(LegacySourceFile file)
    {
        string script;
        try
        {
            script = s_strictUtf8.GetString(file.Content);
        }
        catch (DecoderFallbackException exception)
        {
            throw new LegacyDataException($"Soubor {file.FileName} není v kódování UTF-8.", exception);
        }

        try
        {
            return SqlInsertParser.Parse(script);
        }
        catch (LegacyDataException exception)
        {
            throw new LegacyDataException($"Soubor {file.FileName}: {exception.Message}", exception);
        }
    }

    private static void Collect(
        SqlInsertStatement statement,
        LegacySourceFile file,
        Dictionary<string, List<LegacyRecord>> tables,
        List<LegacyMigrationIssue> issues)
    {
        string? table = s_knownTables.FirstOrDefault(known => known.Equals(statement.Table, StringComparison.OrdinalIgnoreCase));
        if (table is null)
        {
            issues.Add(new LegacyMigrationIssue(
                LegacyIssueSeverity.Warning,
                LegacyIssueCode.UnknownTable,
                statement.Table,
                null,
                $"Soubor {file.FileName} obsahuje data pro neznámou tabulku {statement.Table}; {statement.Rows.Count} záznamů bylo přeskočeno."));
            return;
        }

        if (!tables.TryGetValue(table, out List<LegacyRecord>? records))
        {
            records = [];
            tables[table] = records;
        }

        records.AddRange(statement.Rows.Select(row => new LegacyRecord(
            table,
            statement.Columns.Select((column, index) => KeyValuePair.Create(column, row[index])))));
    }

    private static IEnumerable<LegacyRecord> Rows(Dictionary<string, List<LegacyRecord>> tables, string table) =>
        tables.GetValueOrDefault(table) ?? [];

    private static LegacyCodebookItem MapCodebookItem(LegacyRecord record, int id) => new(
        id,
        record.GetText("Nazev"),
        record.GetText("Poznamka"),
        record.GetFlag("Aktivni", fallback: true),
        record.GetDateTime("VytvorenoDatumCas"));

    private static LegacyTechnique MapTechnique(LegacyRecord record, int id) => new(
        id,
        record.GetText("Nazev"),
        record.GetText("Poznamka"),
        record.GetInt("PocetDnuPlanovani"),
        record.GetFlag("Aktivni", fallback: true),
        record.GetFlag("VyzadujeOvereni", fallback: false),
        record.GetDateTime("VytvorenoDatumCas"));

    private static LegacyStaffMember MapStaffMember(LegacyRecord record, int id) => new(
        id,
        record.GetText("Prijmeni"),
        record.GetText("Jmeno"),
        record.GetFlag("Aktivni", fallback: true),
        record.GetDateTime("VytvorenoDatumCas"));

    private static LegacyPatient MapPatient(LegacyRecord record, int id) => new(
        id,
        record.GetText("RodneCislo"),
        record.GetText("Prijmeni"),
        record.GetText("Jmeno"),
        record.GetDateTime("VytvorenoDatumCas"));

    private static LegacySeries MapSeries(LegacyRecord record, int id) => new(
        id,
        record.GetInt("PacientID"),
        record.GetText("Nazev"),
        record.GetDate("CtSimDatum"),
        record.GetInt("FyzikStazeniID"),
        record.GetDateTime("StazenoDatumCas"),
        record.GetInt("LekarKonturaceID"),
        record.GetDateTime("KonturaceDatumCas"),
        record.GetDate("ZahajeniDatum"),
        record.GetDate("ZakresleniDatum"),
        record.GetInt("FyzikPlanovaniID"),
        record.GetDateTime("PlanovaniDatumCas"),
        record.GetFlag("Archivovano", fallback: false),
        record.GetFlag("Odstraneno", fallback: false),
        record.GetText("Poznamka"),
        record.GetDateTime("VytvorenoDatumCas"));

    private static LegacyCourse MapCourse(LegacyRecord record, int id) => new(
        id,
        record.GetInt("SerieID"),
        record.GetText("Nazev"),
        record.GetInt("LokalitaID"),
        record.GetInt("TechnikaID"),
        record.GetInt("UrychlovacID"),
        record.GetFlag("Naplanovano", fallback: false),
        record.GetFlag("Overeno", fallback: false),
        record.GetFlag("Aktivni", fallback: true),
        record.GetText("Poznamka"),
        record.GetDateTime("VytvorenoDatumCas"));
}
