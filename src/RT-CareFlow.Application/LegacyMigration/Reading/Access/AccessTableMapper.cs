using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reporting;

namespace RT_CareFlow.Application.LegacyMigration.Reading.Access;

/// <summary>
/// Maps the tables of the legacy Access application to the common <see cref="LegacyDataset"/>.
/// In Access one row of <c>TBL_Pacient_nove_reseni</c> is a patient and a series at once, so the rows are
/// split: rows sharing a birth number become one patient with several series.
/// </summary>
public static class AccessTableMapper
{
    /// <summary>Table of treatment machines.</summary>
    public const string AcceleratorTable = "TBL_Urychlovac";

    /// <summary>Table of irradiation techniques.</summary>
    public const string TechniqueTable = "TBL_Technika";

    /// <summary>Table of anatomical locations.</summary>
    public const string LocationTable = "TBL_Lokalita";

    /// <summary>Table of physicists.</summary>
    public const string PhysicistTable = "TBL_Fyzik";

    /// <summary>Table of doctors.</summary>
    public const string DoctorTable = "TBL_Lekar";

    /// <summary>Table of patients with their series.</summary>
    public const string TreatmentTable = "TBL_Pacient_nove_reseni";

    /// <summary>Table of courses.</summary>
    public const string CourseTable = "TBL_Kurz_nove_reseni";

    /// <summary>Name given to a series that has no course to derive the name from.</summary>
    public const string DefaultSeriesName = "C1";

    /// <summary>Gets the tables the Access database must contain.</summary>
    public static IReadOnlyList<string> RequiredTables { get; } =
    [
        AcceleratorTable, TechniqueTable, LocationTable, PhysicistTable, DoctorTable, TreatmentTable, CourseTable,
    ];

    /// <summary>Maps the rows of the Access tables to a dataset.</summary>
    /// <param name="tables">Rows keyed by table name; must contain every table of <see cref="RequiredTables"/>.</param>
    /// <returns>The dataset together with the problems found while mapping.</returns>
    /// <exception cref="LegacyDataException">Thrown when a required table is missing.</exception>
    public static LegacyReadResult Map(IReadOnlyDictionary<string, IReadOnlyList<LegacyRecord>> tables)
    {
        ArgumentNullException.ThrowIfNull(tables);

        List<string> missing = RequiredTables.Where(table => !tables.ContainsKey(table)).ToList();
        if (missing.Count > 0)
        {
            throw new LegacyDataException(
                $"Databáze neobsahuje očekávané tabulky: {string.Join(", ", missing)}. Jde o databázi původní aplikace?");
        }

        var issues = new List<LegacyMigrationIssue>();
        List<LegacyCourse> courses = LegacyRecordMapping.MapAll(
            tables[CourseTable], "ID", LegacyEntityType.Kurz, issues, MapCourse);
        List<Treatment> treatments = LegacyRecordMapping.MapAll(
            tables[TreatmentTable], "ID", LegacyEntityType.Serie, issues, MapTreatment);

        Dictionary<int, int> patientIdByTreatmentId = [];
        List<LegacyPatient> patients = GroupPatients(treatments, patientIdByTreatmentId, issues);
        ILookup<int?, LegacyCourse> coursesBySeries = courses.ToLookup(course => course.SeriesId);
        List<LegacySeries> series = treatments
            .Select(treatment => ToSeries(treatment, patientIdByTreatmentId[treatment.Id], coursesBySeries[treatment.Id]))
            .ToList();

        var dataset = new LegacyDataset(
            LegacyRecordMapping.MapAll(tables[AcceleratorTable], "ID_urychlovac", LegacyEntityType.Urychlovac, issues, MapCodebookItem),
            LegacyRecordMapping.MapAll(tables[TechniqueTable], "ID_technika", LegacyEntityType.Technika, issues, MapTechnique),
            LegacyRecordMapping.MapAll(tables[LocationTable], "ID_lokalita", LegacyEntityType.Lokalita, issues, MapCodebookItem),
            LegacyRecordMapping.MapAll(tables[PhysicistTable], "ID_fyzik", LegacyEntityType.Uzivatel, issues, MapStaffMember),
            LegacyRecordMapping.MapAll(tables[DoctorTable], "ID_lekar", LegacyEntityType.Uzivatel, issues, MapStaffMember),
            patients,
            series,
            courses);

        return new LegacyReadResult(dataset, issues);
    }

    private static List<LegacyPatient> GroupPatients(
        List<Treatment> treatments,
        Dictionary<int, int> patientIdByTreatmentId,
        List<LegacyMigrationIssue> issues)
    {
        var patients = new List<LegacyPatient>();
        IEnumerable<IGrouping<string, Treatment>> groups = treatments
            .OrderBy(treatment => treatment.Id)
            .GroupBy(treatment => PatientKey(treatment), StringComparer.Ordinal);

        foreach (IGrouping<string, Treatment> group in groups)
        {
            Treatment first = group.First();
            patients.Add(new LegacyPatient(first.Id, first.BirthNumber, first.LastName, first.FirstName, first.CreatedAtLocal));

            foreach (Treatment treatment in group)
            {
                patientIdByTreatmentId[treatment.Id] = first.Id;
                if (!SameName(first, treatment))
                {
                    issues.Add(new LegacyMigrationIssue(
                        LegacyIssueSeverity.Warning,
                        LegacyIssueCode.NameMismatch,
                        LegacyEntityType.Pacient.ToString(),
                        treatment.Id.ToString(System.Globalization.CultureInfo.InvariantCulture),
                        $"Pacient s rodným číslem {first.BirthNumber} je v záznamu {treatment.Id} veden jako "
                        + $"{treatment.LastName} {treatment.FirstName}, použito bylo jméno {first.LastName} {first.FirstName} ze záznamu {first.Id}."));
                }
            }
        }

        return patients;
    }

    /// <summary>
    /// Rows with the same birth number are one person. A row without a birth number cannot be matched
    /// to anybody, so it stays a patient of its own (and is rejected later for the missing number).
    /// </summary>
    private static string PatientKey(Treatment treatment)
    {
        string birthNumber = BirthNumber.Normalize(treatment.BirthNumber);
        return birthNumber.Length > 0 ? birthNumber : $"#{treatment.Id}";
    }

    private static bool SameName(Treatment left, Treatment right) =>
        string.Equals(left.LastName, right.LastName, StringComparison.OrdinalIgnoreCase)
        && string.Equals(left.FirstName, right.FirstName, StringComparison.OrdinalIgnoreCase);

    private static LegacySeries ToSeries(Treatment treatment, int patientId, IEnumerable<LegacyCourse> courses) => new(
        treatment.Id,
        patientId,
        treatment.SeriesName ?? SeriesNameFromCourses(courses),
        treatment.CtSimulationDate,
        treatment.DownloadedById,
        DownloadedAtLocal: null,
        treatment.ContouredById,
        ContouredAtLocal: null,
        treatment.TreatmentStartDate,
        treatment.ContouringDate,
        treatment.PlannedById,
        PlannedAtLocal: null,
        treatment.IsArchived,
        treatment.IsDeleted,
        treatment.Note,
        treatment.CreatedAtLocal);

    /// <summary>Access names only the courses (<c>C2.1</c>); the series is the part before the dot (<c>C2</c>).</summary>
    private static string SeriesNameFromCourses(IEnumerable<LegacyCourse> courses)
    {
        string? courseName = courses
            .OrderBy(course => course.Id)
            .Select(course => course.Name)
            .FirstOrDefault(name => name is not null);

        return courseName is null ? DefaultSeriesName : ImportParsing.SerieName(courseName);
    }

    private static Treatment MapTreatment(LegacyRecord record, int id) => new(
        id,
        record.GetText("RC"),
        record.GetText("Prijmeni"),
        record.GetText("Jmeno"),
        record.GetText("Kurz"),
        record.GetDate("Simulace"),
        record.GetInt("ID_fyzik_stazeno"),
        record.GetInt("ID_lekar"),
        record.GetDate("Zahajeni"),
        record.GetDate("Zakresleno"),
        record.GetInt("ID_fyzik"),
        record.GetFlag("Archivovano", fallback: false),
        record.GetFlag("Odstraneno", fallback: false),
        record.GetText("Poznamka"),
        record.GetDateTime("Vytvoreno"));

    private static LegacyCourse MapCourse(LegacyRecord record, int id) => new(
        id,
        record.GetInt("ID_Pacienta"),
        record.GetText("Kurz"),
        record.GetInt("ID_lokalita"),
        record.GetInt("ID_technika"),
        record.GetInt("ID_urychlovac"),
        record.GetFlag("Naplanovano", fallback: false),
        record.GetFlag("Overeno", fallback: false),
        IsActive: true,
        Note: null,
        record.GetDateTime("Vytvoreno"));

    private static LegacyCodebookItem MapCodebookItem(LegacyRecord record, int id) => new(
        id,
        record.GetText("Nazev"),
        record.GetText("Poznamka"),
        record.GetFlag("Aktivni", fallback: true),
        record.GetDateTime("Vytvoreno"));

    private static LegacyTechnique MapTechnique(LegacyRecord record, int id) => new(
        id,
        record.GetText("Nazev"),
        record.GetText("Poznamka"),
        record.GetInt("PocetDnuPlanovani"),
        record.GetFlag("Aktivni", fallback: true),
        record.GetFlag("Overeni", fallback: false),
        record.GetDateTime("Vytvoreno"));

    private static LegacyStaffMember MapStaffMember(LegacyRecord record, int id) => new(
        id,
        record.GetText("Prijmeni"),
        record.GetText("Jmeno"),
        record.GetFlag("Aktivni", fallback: true),
        record.GetDateTime("Vytvoreno"));

    private sealed record Treatment(
        int Id,
        string? BirthNumber,
        string? LastName,
        string? FirstName,
        string? SeriesName,
        DateOnly? CtSimulationDate,
        int? DownloadedById,
        int? ContouredById,
        DateOnly? TreatmentStartDate,
        DateOnly? ContouringDate,
        int? PlannedById,
        bool IsArchived,
        bool IsDeleted,
        string? Note,
        DateTime? CreatedAtLocal);
}
