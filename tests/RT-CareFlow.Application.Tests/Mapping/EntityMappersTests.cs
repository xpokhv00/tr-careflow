using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.Tests.Mapping;

[TestFixture]
public class EntityMappersTests
{
    private const string BirthNumber = "9001011234";
    private const string Author = "operator";

    private static readonly DateTime s_createdAt = new(2026, 11, 20, 7, 30, 0, DateTimeKind.Utc);

    [Test]
    public void SerieToListItem_SeriesWithPatient_CarriesThePatientIdentityAndTheDeadline()
    {
        Serie series = Series();
        series.ZahajeniDatum = new DateOnly(2026, 11, 30);

        SerieListItemDto item = SerieMapper.ToListItem(series);

        item.Should().BeEquivalentTo(new
        {
            SerieID = 38382,
            PacientID = 512,
            RodneCislo = BirthNumber,
            PacientFullName = "Novák Jan",
            Name = "C1",
            ZahajeniDatum = new DateOnly(2026, 11, 30),
            OVS = new DateOnly(2026, 11, 27),
            Archivovano = false,
            Odstraneno = false,
            VytvorenoKym = Author,
            VytvorenoDatumCas = s_createdAt,
        });
    }

    [Test]
    public void SerieToListItem_AnySeries_IncludesTheWorkflowState()
    {
        Serie series = Series();
        series.ZakresleniDatum = new DateOnly(2026, 11, 23);

        SerieListItemDto item = SerieMapper.ToListItem(series);

        item.Workflow.Should().Be(WorkflowMapper.Map(series));
        item.Workflow.CompletedSteps.Should().Be(1);
    }

    [Test]
    public void SerieToDetail_SeriesWithActiveAndDeletedCourses_ListsOnlyTheActiveOnes()
    {
        Serie series = Series();
        series.Note = "kontrolní CT za 14 dní";
        series.Kurzy.Add(Course(46917, "C1.1", isActive: true));
        series.Kurzy.Add(Course(46918, "C1.2", isActive: false));

        SerieDetailDto detail = SerieMapper.ToDetail(series);

        detail.Kurzy.Should().ContainSingle().Which.Name.Should().Be("C1.1");
        detail.Note.Should().Be("kontrolní CT za 14 dní");
    }

    [Test]
    public void KurzToDto_CourseWithLoadedCodebookItems_CarriesTheirNames()
    {
        Kurz course = Course(46917, "C1.1", isActive: true);
        course.LokalitaID = 88;
        course.Lokalita = new Lokalita { LokalitaID = 88, Name = "pánev - prostata" };
        course.TechnikaID = 3;
        course.Technika = new Technika { TechnikaID = 3, Name = "IMRT" };
        course.UrychlovacID = 11;
        course.Urychlovac = new Urychlovac { UrychlovacID = 11, Name = "LU2" };

        KurzDto dto = KurzMapper.ToDto(course);

        dto.Should().BeEquivalentTo(new
        {
            KurzID = 46917,
            SerieID = 38382,
            Name = "C1.1",
            LokalitaID = 88,
            LokalitaName = "pánev - prostata",
            TechnikaID = 3,
            TechnikaName = "IMRT",
            UrychlovacID = 11,
            UrychlovacName = "LU2",
            Aktivni = true,
        });
    }

    [Test]
    public void KurzToDto_CourseWithoutCodebookItems_LeavesTheNamesEmpty()
    {
        Kurz course = Course(46917, "C1.1", isActive: true);

        KurzDto dto = KurzMapper.ToDto(course);

        dto.LokalitaName.Should().BeNull();
        dto.TechnikaName.Should().BeNull();
        dto.UrychlovacName.Should().BeNull();
    }

    [Test]
    public void PacientToDto_Patient_CarriesTheNameAndAuditStamp()
    {
        Pacient patient = Patient();

        PacientDto dto = PacientMapper.ToDto(patient);

        dto.Should().Be(new PacientDto(512, "Novák", "Jan", "Novák Jan", Author, s_createdAt, null, null));
    }

    [Test]
    public void UzivatelToDto_Worker_CarriesTheFullNameAndRole()
    {
        var doctor = new Uzivatel { UzivatelID = 7, ExternalID = "dvorakova", LastName = "Dvořáková", FirstName = "Eva", Role = UzivatelRole.Lekar };
        doctor.SetCreated(Author, s_createdAt);

        UzivatelDto dto = UzivatelMapper.ToDto(doctor);

        dto.Should().Be(new UzivatelDto(7, "dvorakova", "Dvořáková", "Eva", "Dvořáková Eva", UzivatelRole.Lekar, true, Author, s_createdAt, null, null));
    }

    [TestCase(ImportStav.Prijato, ImportZpracovaniStav.Prijato)]
    [TestCase(ImportStav.Zpracovano, ImportZpracovaniStav.Zpracovano)]
    [TestCase(ImportStav.Duplicita, ImportZpracovaniStav.Duplicita)]
    [TestCase(ImportStav.Zamitnuto, ImportZpracovaniStav.Zamitnuto)]
    [TestCase(ImportStav.Chyba, ImportZpracovaniStav.Chyba)]
    public void ImportToZpracovaniStav_StateOfAnImportRow_IsReportedAsTheStateOfTheSameName(ImportStav state, ImportZpracovaniStav expected)
    {
        ImportZpracovaniStav reported = ImportMapper.ToZpracovaniStav(state);

        reported.Should().Be(expected);
    }

    [Test]
    public void ImportToZpracovaniStav_EveryStateOfAnImportRow_KeepsItsName()
    {
        ImportStav[] states = Enum.GetValues<ImportStav>();

        IEnumerable<string> reportedNames = states.Select(state => ImportMapper.ToZpracovaniStav(state).ToString());

        reportedNames.Should().Equal(states.Select(state => state.ToString()));
    }

    [Test]
    public void ImportToZpracovaniStav_UndefinedState_Throws()
    {
        const ImportStav Undefined = (ImportStav)99;

        Action convert = () => ImportMapper.ToZpracovaniStav(Undefined);

        convert.Should().Throw<ArgumentOutOfRangeException>().WithParameterName("state");
    }

    private static Pacient Patient()
    {
        var patient = new Pacient { PacientID = 512, RodneCislo = BirthNumber, LastName = "Novák", FirstName = "Jan" };
        patient.SetCreated(Author, s_createdAt);
        return patient;
    }

    private static Serie Series()
    {
        var series = new Serie { SerieID = 38382, PacientID = 512, Pacient = Patient(), Name = "C1" };
        series.SetCreated(Author, s_createdAt);
        return series;
    }

    private static Kurz Course(int id, string name, bool isActive)
    {
        var course = new Kurz { KurzID = id, SerieID = 38382, Name = name, Aktivni = isActive };
        course.SetCreated(Author, s_createdAt);
        return course;
    }
}
