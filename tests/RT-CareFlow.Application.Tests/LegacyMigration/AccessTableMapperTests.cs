using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Application.LegacyMigration.Reading.Access;
using RT_CareFlow.Application.LegacyMigration.Reporting;

namespace RT_CareFlow.Application.Tests.LegacyMigration;

[TestFixture]
public class AccessTableMapperTests
{
    private static readonly DateTime s_created = new(2026, 8, 31, 14, 0, 25);

    [Test]
    public void Map_DatabaseWithoutRequiredTables_ThrowsListingThem()
    {
        var tables = new Dictionary<string, IReadOnlyList<LegacyRecord>>
        {
            [AccessTableMapper.TreatmentTable] = [],
        };

        Action map = () => AccessTableMapper.Map(tables);

        map.Should().Throw<LegacyDataException>()
            .WithMessage("*TBL_Urychlovac, TBL_Technika, TBL_Lokalita, TBL_Fyzik, TBL_Lekar, TBL_Kurz_nove_reseni*");
    }

    [Test]
    public void Map_TreatmentRow_IsSplitIntoPatientAndSeries()
    {
        var tables = Tables(treatments:
        [
            Treatment(38384, "7507191094", "Phan", "Jana", simulace: new DateTime(2026, 9, 8), zahajeni: new DateTime(2026, 9, 8),
                zakresleno: new DateTime(2026, 9, 2), stazeno: 30, lekar: 45, fyzik: 21, archivovano: true, poznamka: "nové CT"),
        ]);

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Issues.Should().BeEmpty();
        result.Dataset.Patients.Should().Equal(new LegacyPatient(38384, "7507191094", "Phan", "Jana", s_created));
        result.Dataset.Series.Should().Equal(new LegacySeries(
            Id: 38384,
            PatientId: 38384,
            Name: "C1",
            CtSimulationDate: new DateOnly(2026, 9, 8),
            DownloadedById: 30,
            DownloadedAtLocal: null,
            ContouredById: 45,
            ContouredAtLocal: null,
            TreatmentStartDate: new DateOnly(2026, 9, 8),
            ContouringDate: new DateOnly(2026, 9, 2),
            PlannedById: 21,
            PlannedAtLocal: null,
            IsArchived: true,
            IsDeleted: false,
            Note: "nové CT",
            CreatedAtLocal: s_created));
    }

    [Test]
    public void Map_RowsSharingBirthNumber_BecomeOnePatientWithSeveralSeries()
    {
        var tables = Tables(treatments:
        [
            Treatment(200, "900101/1234", "Novák", "Jan"),
            Treatment(100, "9001011234", "Novák", "Jan"),
        ]);

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Dataset.Patients.Should().ContainSingle().Which.Id.Should().Be(100);
        result.Dataset.Series.Select(series => (series.Id, series.PatientId)).Should().BeEquivalentTo([(100, (int?)100), (200, (int?)100)]);
        result.Issues.Should().BeEmpty();
    }

    [Test]
    public void Map_RowsSharingBirthNumberWithDifferentNames_ReportsNameMismatch()
    {
        var tables = Tables(treatments:
        [
            Treatment(100, "9001011234", "Novák", "Jan"),
            Treatment(200, "9001011234", "Nowak", "Jan"),
        ]);

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Dataset.Patients.Should().ContainSingle().Which.LastName.Should().Be("Novák");
        result.Issues.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            Severity = LegacyIssueSeverity.Warning,
            Code = LegacyIssueCode.NameMismatch,
            Entity = "Pacient",
            LegacyId = "200",
        });
    }

    [Test]
    public void Map_RowsWithoutBirthNumber_StaySeparatePatients()
    {
        var tables = Tables(treatments:
        [
            Treatment(100, null, "Novák", "Jan"),
            Treatment(200, null, "Novák", "Jan"),
        ]);

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Dataset.Patients.Select(patient => patient.Id).Should().Equal(100, 200);
    }

    [Test]
    public void Map_SeriesWithCourses_IsNamedAfterItsFirstCourse()
    {
        var tables = Tables(
            treatments: [Treatment(38394, "8411194567", "Nagy", "Josef")],
            courses: [Course(46950, 38394, "C2.2"), Course(46931, 38394, "C2.1")]);

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Dataset.Series.Should().ContainSingle().Which.Name.Should().Be("C2");
    }

    [Test]
    public void Map_SeriesWithoutCourses_GetsDefaultName()
    {
        var tables = Tables(treatments: [Treatment(38382, "1301112203", "Kowalski", "Zdeněk")]);

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Dataset.Series.Should().ContainSingle().Which.Name.Should().Be(AccessTableMapper.DefaultSeriesName);
    }

    [Test]
    public void Map_CourseRow_PointsToItsSeries()
    {
        var tables = Tables(
            treatments: [Treatment(38383, "3709193447", "Khalil", "Zdeněk")],
            courses: [Course(46917, 38383, "C1.1", lokalita: 90, technika: null, urychlovac: 5, naplanovano: true)]);

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Dataset.Courses.Should().Equal(new LegacyCourse(46917, 38383, "C1.1", 90, null, 5, true, false, true, null, s_created));
    }

    [Test]
    public void Map_CodebookAndStaffTables_MapsRows()
    {
        var tables = Tables();
        tables[AccessTableMapper.TechniqueTable] =
        [
            Row(AccessTableMapper.TechniqueTable, ("ID_technika", 2), ("Nazev", "IMRT"), ("Poznamka", DBNull.Value),
                ("Vytvoreno", s_created), ("PocetDnuPlanovani", 5), ("Aktivni", true), ("Overeni", true)),
        ];
        tables[AccessTableMapper.DoctorTable] =
        [
            Row(AccessTableMapper.DoctorTable, ("ID_lekar", 1), ("Prijmeni", "B-anonym"), ("Jmeno", "Lukáš"), ("Vytvoreno", s_created), ("Aktivni", false)),
        ];

        LegacyReadResult result = AccessTableMapper.Map(tables);

        result.Dataset.Techniques.Should().Equal(new LegacyTechnique(2, "IMRT", null, 5, true, true, s_created));
        result.Dataset.Doctors.Should().Equal(new LegacyStaffMember(1, "B-anonym", "Lukáš", false, s_created));
    }

    private static Dictionary<string, IReadOnlyList<LegacyRecord>> Tables(
        IReadOnlyList<LegacyRecord>? treatments = null,
        IReadOnlyList<LegacyRecord>? courses = null)
    {
        Dictionary<string, IReadOnlyList<LegacyRecord>> tables = AccessTableMapper.RequiredTables
            .ToDictionary(table => table, _ => (IReadOnlyList<LegacyRecord>)[]);
        tables[AccessTableMapper.TreatmentTable] = treatments ?? [];
        tables[AccessTableMapper.CourseTable] = courses ?? [];
        return tables;
    }

    private static LegacyRecord Treatment(
        int id,
        string? rc,
        string prijmeni,
        string jmeno,
        DateTime? simulace = null,
        DateTime? zahajeni = null,
        DateTime? zakresleno = null,
        int? stazeno = null,
        int? lekar = null,
        int? fyzik = null,
        bool archivovano = false,
        string? poznamka = null) =>
        Row(
            AccessTableMapper.TreatmentTable,
            ("ID", id),
            ("RC", rc),
            ("Prijmeni", prijmeni),
            ("Jmeno", jmeno),
            ("Kurz", DBNull.Value),
            ("ID_fyzik_stazeno", stazeno),
            ("ID_lekar", lekar),
            ("Simulace", simulace),
            ("Zahajeni", zahajeni),
            ("Zakresleno", zakresleno),
            ("ID_fyzik", fyzik),
            ("Vytvoreno", s_created),
            ("Archivovano", archivovano),
            ("Odstraneno", false),
            ("Poznamka", poznamka));

    private static LegacyRecord Course(
        int id,
        int seriesId,
        string name,
        int? lokalita = null,
        int? technika = null,
        int? urychlovac = null,
        bool naplanovano = false) =>
        Row(
            AccessTableMapper.CourseTable,
            ("ID", id),
            ("ID_Pacienta", seriesId),
            ("Kurz", name),
            ("ID_lokalita", lokalita),
            ("ID_technika", technika),
            ("ID_urychlovac", urychlovac),
            ("Vytvoreno", s_created),
            ("Naplanovano", naplanovano),
            ("Overeno", false));

    private static LegacyRecord Row(string table, params (string Column, object? Value)[] values) =>
        new(table, values.Select(pair => KeyValuePair.Create(pair.Column, pair.Value)));
}
