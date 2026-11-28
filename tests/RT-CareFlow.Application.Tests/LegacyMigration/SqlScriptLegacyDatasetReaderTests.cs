using System.Text;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Application.LegacyMigration.Reading.SqlScripts;
using RT_CareFlow.Application.LegacyMigration.Reporting;

namespace RT_CareFlow.Application.Tests.LegacyMigration;

[TestFixture]
public class SqlScriptLegacyDatasetReaderTests
{
    private SqlScriptLegacyDatasetReader _reader = null!;

    [SetUp]
    public void SetUp() => _reader = new SqlScriptLegacyDatasetReader();

    [TestCase("data.sql", true)]
    [TestCase("Naplneni pacientu.txt", true)]
    [TestCase("DATA.SQL", true)]
    [TestCase("planovani.accdb", false)]
    [TestCase("pacienti.csv", false)]
    public void CanRead_SingleFile_DependsOnExtension(string fileName, bool expected)
    {
        _reader.CanRead([Script(fileName, string.Empty)]).Should().Be(expected);
    }

    [Test]
    public void CanRead_NoFiles_ReturnsFalse()
    {
        _reader.CanRead([]).Should().BeFalse();
    }

    [Test]
    public void CanRead_ScriptsMixedWithAnotherFormat_ReturnsFalse()
    {
        _reader.CanRead([Script("data.sql", string.Empty), Script("planovani.accdb", string.Empty)]).Should().BeFalse();
    }

    [Test]
    public async Task ReadAsync_CodebookTables_MapsAcceleratorsTechniquesAndLocations()
    {
        const string Sql = """
            INSERT INTO dbo.Urychlovac (UrychlovacID, Nazev, Poznamka, VytvorenoDatumCas, Aktivni)
            VALUES (4, 'LU2', 'Varian Clinac 2100CD', '2013-03-15 07:50:00', 0);
            INSERT INTO dbo.Technika (TechnikaID, Nazev, Poznamka, VytvorenoDatumCas, PocetDnuPlanovani, Aktivni, VyzadujeOvereni)
            VALUES (2, 'IMRT', 'Intensity-modulated radiation therapy', '2013-03-15 07:50:00', 5, 1, 1);
            INSERT INTO dbo.Lokalita (LokalitaID, Nazev, Poznamka, VytvorenoDatumCas, Aktivni)
            VALUES (80, N'hlava - mozek', NULL, '2014-03-31 13:53:47', 1);
            """;

        LegacyReadResult result = await _reader.ReadAsync([Script("ciselniky.sql", Sql)], CancellationToken.None);

        result.Issues.Should().BeEmpty();
        result.Dataset.Accelerators.Should().Equal(
            new LegacyCodebookItem(4, "LU2", "Varian Clinac 2100CD", false, new DateTime(2013, 3, 15, 7, 50, 0)));
        result.Dataset.Techniques.Should().Equal(
            new LegacyTechnique(2, "IMRT", "Intensity-modulated radiation therapy", 5, true, true, new DateTime(2013, 3, 15, 7, 50, 0)));
        result.Dataset.Locations.Should().Equal(
            new LegacyCodebookItem(80, "hlava - mozek", null, true, new DateTime(2014, 3, 31, 13, 53, 47)));
    }

    [Test]
    public async Task ReadAsync_PhysicistAndDoctorTables_AreKeptApart()
    {
        const string Sql = """
            INSERT INTO dbo.Fyzik (FyzikID, Prijmeni, Jmeno, VytvorenoDatumCas, Aktivni) VALUES (7, N'K-anonym', N'Pavel', '2013-03-15 07:50:00', 1);
            INSERT INTO dbo.Lekar (LekarID, Prijmeni, Jmeno, VytvorenoDatumCas, Aktivni) VALUES (7, N'B-anonym', N'Lukáš', '2013-03-15 07:50:00', 0);
            """;

        LegacyReadResult result = await _reader.ReadAsync([Script("uzivatele.sql", Sql)], CancellationToken.None);

        result.Dataset.Physicists.Should().Equal(
            new LegacyStaffMember(7, "K-anonym", "Pavel", true, new DateTime(2013, 3, 15, 7, 50, 0)));
        result.Dataset.Doctors.Should().Equal(
            new LegacyStaffMember(7, "B-anonym", "Lukáš", false, new DateTime(2013, 3, 15, 7, 50, 0)));
    }

    [Test]
    public async Task ReadAsync_SeriesWithTimestampsComputedByDatabase_LeavesStepTimestampsUnknown()
    {
        const string Sql = """
            INSERT INTO dbo.Serie (SerieID, PacientID, Nazev, FyzikStazeniID, StazenoDatumCas, LekarKonturaceID, KonturaceDatumCas, ZahajeniDatum, ZakresleniDatum, FyzikPlanovaniID, PlanovaniDatumCas, Archivovano, Odstraneno, Poznamka, VytvorenoDatumCas)
            VALUES (38384, 38384, N'C1', 30, SYSDATETIME(), 45, SYSDATETIME(), '2026-09-08', '2026-09-02', 21, SYSDATETIME(), 1, 0, N'nové CT', '2026-08-31 14:02:42');
            """;

        LegacyReadResult result = await _reader.ReadAsync([Script("serie.sql", Sql)], CancellationToken.None);

        result.Dataset.Series.Should().Equal(new LegacySeries(
            Id: 38384,
            PatientId: 38384,
            Name: "C1",
            CtSimulationDate: null,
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
            CreatedAtLocal: new DateTime(2026, 8, 31, 14, 2, 42)));
    }

    [Test]
    public async Task ReadAsync_PatientAndCourseTables_MapsRows()
    {
        const string Sql = """
            INSERT INTO dbo.Pacient (PacientID, RodneCislo, Prijmeni, Jmeno, VytvorenoDatumCas, ZmenenoDatumCas)
            VALUES (38382, '1301112203', N'Kowalski', N'Zdeněk', SYSDATETIME(), SYSDATETIME());
            INSERT INTO dbo.Kurz (KurzID, SerieID, Nazev, LokalitaID, TechnikaID, UrychlovacID, Naplanovano, Overeno, VytvorenoDatumCas)
            VALUES (46917, 38383, N'C1.1', 90, NULL, 5, 1, 0, '2026-08-31 14:01:53');
            """;

        LegacyReadResult result = await _reader.ReadAsync([Script("data.sql", Sql)], CancellationToken.None);

        result.Dataset.Patients.Should().Equal(new LegacyPatient(38382, "1301112203", "Kowalski", "Zdeněk", null));
        result.Dataset.Courses.Should().Equal(new LegacyCourse(
            46917, 38383, "C1.1", 90, null, 5, true, false, true, null, new DateTime(2026, 8, 31, 14, 1, 53)));
    }

    [Test]
    public async Task ReadAsync_SeveralFiles_MergesTheirRows()
    {
        LegacySourceFile first = Script("a.sql", "INSERT INTO Lokalita (LokalitaID, Nazev) VALUES (80, 'hlava');");
        LegacySourceFile second = Script("b.txt", "INSERT INTO Lokalita (LokalitaID, Nazev) VALUES (81, 'krk');");

        LegacyReadResult result = await _reader.ReadAsync([first, second], CancellationToken.None);

        result.Dataset.Locations.Select(location => location.Id).Should().Equal(80, 81);
    }

    [Test]
    public async Task ReadAsync_UnknownTable_ReportsWarningAndSkipsItsRows()
    {
        const string Sql = """
            INSERT INTO dbo.Svatky (ID, Nazev) VALUES (1, 'Nový rok'), (2, 'Svátek práce');
            INSERT INTO dbo.Lokalita (LokalitaID, Nazev) VALUES (80, 'hlava');
            """;

        LegacyReadResult result = await _reader.ReadAsync([Script("data.sql", Sql)], CancellationToken.None);

        result.Issues.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            Severity = LegacyIssueSeverity.Warning,
            Code = LegacyIssueCode.UnknownTable,
            Entity = "Svatky",
        });
        result.Dataset.Locations.Should().ContainSingle();
    }

    [Test]
    public async Task ReadAsync_RowWithValueOfWrongType_ReportsErrorAndSkipsOnlyThatRow()
    {
        const string Sql = "INSERT INTO Kurz (KurzID, SerieID, Nazev) VALUES (1, 'neznámá', 'C1.1'), (2, 38383, 'C1.2');";

        LegacyReadResult result = await _reader.ReadAsync([Script("kurzy.sql", Sql)], CancellationToken.None);

        result.Dataset.Courses.Select(course => course.Id).Should().Equal(2);
        result.Issues.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            Severity = LegacyIssueSeverity.Error,
            Code = LegacyIssueCode.InvalidValue,
            Entity = "Kurz",
            LegacyId = "1",
        });
    }

    [Test]
    public async Task ReadAsync_FileThatIsNotUtf8_ThrowsNamingTheFile()
    {
        var file = new LegacySourceFile("pacienti.sql", Encoding.Latin1.GetBytes("INSERT INTO Pacient (Jmeno) VALUES ('Zdeněk Řehoř ý');"));

        Func<Task> read = () => _reader.ReadAsync([file], CancellationToken.None);

        await read.Should().ThrowAsync<LegacyDataException>().WithMessage("Soubor pacienti.sql není v kódování UTF-8.");
    }

    [Test]
    public async Task ReadAsync_ScriptWithSyntaxError_ThrowsNamingTheFileAndLine()
    {
        Func<Task> read = () => _reader.ReadAsync([Script("kurzy.sql", "INSERT INTO Kurz (KurzID) VALUES (1, 2);")], CancellationToken.None);

        await read.Should().ThrowAsync<LegacyDataException>().WithMessage("Soubor kurzy.sql: Řádek 1:*");
    }

    [Test]
    public async Task ReadAsync_ScriptWithoutLegacyTables_Throws()
    {
        Func<Task> read = () => _reader.ReadAsync([Script("schema.sql", "CREATE TABLE dbo.Kurz (KurzID INT);")], CancellationToken.None);

        await read.Should().ThrowAsync<LegacyDataException>().WithMessage("Skripty neobsahují žádná data*");
    }

    [Test]
    public async Task ReadAsync_ExportShippedWithTheApplication_ReadsEveryRecordWithoutIssues()
    {
        string folder = Path.Combine(TestContext.CurrentContext.TestDirectory, "LegacyData");
        List<LegacySourceFile> files = Directory.GetFiles(folder, "*.sql")
            .Select(path => new LegacySourceFile(Path.GetFileName(path), File.ReadAllBytes(path)))
            .ToList();

        LegacyReadResult result = await _reader.ReadAsync(files, CancellationToken.None);

        result.Issues.Should().BeEmpty();
        result.Dataset.Accelerators.Should().HaveCount(10);
        result.Dataset.Techniques.Should().HaveCount(9);
        result.Dataset.Locations.Should().HaveCount(22);
        result.Dataset.Physicists.Should().HaveCount(29);
        result.Dataset.Doctors.Should().HaveCount(41);
        result.Dataset.Patients.Should().HaveCount(116);
        result.Dataset.Series.Should().HaveCount(116);
        result.Dataset.Courses.Should().HaveCount(96);
    }

    private static LegacySourceFile Script(string fileName, string sql) => new(fileName, Encoding.UTF8.GetBytes(sql));
}
