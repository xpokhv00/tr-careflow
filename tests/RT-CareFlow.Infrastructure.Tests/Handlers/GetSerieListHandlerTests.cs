using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class GetSerieListHandlerTests
{
    private static readonly DateTime s_createdAt = new(2026, 11, 23, 8, 0, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_firstOfDecember = new(2026, 12, 1);
    private static readonly DateOnly s_tenthOfDecember = new(2026, 12, 10);

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task Handle_DefaultQuery_ReturnsTheSeriesNewestFirst()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "C1", createdAt: s_createdAt),
            TestData.Series(patient, "C3", createdAt: s_createdAt.AddDays(2)),
            TestData.Series(patient, "C2", createdAt: s_createdAt.AddDays(1)));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery());

        result.Items.Select(item => item.Name).Should().Equal("C3", "C2", "C1");
        result.TotalCount.Should().Be(3);
    }

    [Test]
    public async Task Handle_DefaultQuery_LeavesOutArchivedAndDeletedSeries()
    {
        await SeedCurrentArchivedAndDeletedAsync();

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery());

        result.Items.Select(item => item.Name).Should().Equal("current");
    }

    [Test]
    public async Task Handle_ArchivedSeriesRequested_ReturnsOnlyTheArchivedOnes()
    {
        await SeedCurrentArchivedAndDeletedAsync();

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Archivovano: true));

        result.Items.Select(item => item.Name).Should().Equal("archived");
    }

    [Test]
    public async Task Handle_ArchiveFilterNotSet_ReturnsArchivedAndCurrentSeries()
    {
        await SeedCurrentArchivedAndDeletedAsync();

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Archivovano: null));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("current", "archived");
    }

    [Test]
    public async Task Handle_DeletedSeriesRequested_ReturnsOnlyTheDeletedOnes()
    {
        await SeedCurrentArchivedAndDeletedAsync();

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Archivovano: null, Odstraneno: true));

        result.Items.Select(item => item.Name).Should().Equal("deleted");
    }

    [Test]
    public async Task Handle_DeletedFilterNotSet_LeavesOutDeletedSeries()
    {
        await SeedCurrentArchivedAndDeletedAsync();

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Archivovano: null, Odstraneno: null));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("current", "archived");
    }

    [Test]
    public async Task Handle_PatientFilter_ReturnsOnlyTheSeriesOfThatPatient()
    {
        Pacient patient = TestData.Patient();
        Pacient otherPatient = TestData.Patient(TestData.OtherBirthNumber, "Svobodová", "Marie");
        await _database.SeedAsync(TestData.Series(patient, "C1"), TestData.Series(otherPatient, "C2"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(PacientId: otherPatient.PacientID));

        result.Items.Select(item => item.Name).Should().Equal("C2");
    }

    [Test]
    public async Task Handle_PlanningPhysicistFilter_ReturnsOnlyTheSeriesPlannedByThatPhysicist()
    {
        Pacient patient = TestData.Patient();
        Uzivatel physicist = TestData.Physicist();
        Uzivatel otherPhysicist = TestData.Physicist("Horák", "Tomáš");
        await _database.SeedAsync(
            TestData.Series(patient, "planned by Fiala", plannedBy: physicist),
            TestData.Series(patient, "planned by Horák", plannedBy: otherPhysicist),
            TestData.Series(patient, "downloaded by Fiala", downloadedBy: physicist),
            TestData.Series(patient, "not assigned"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(PlanovaniUzivatelId: physicist.UzivatelID));

        result.Items.Select(item => item.Name).Should().Equal("planned by Fiala");
    }

    [Test]
    public async Task Handle_DownloadingPhysicistFilter_ReturnsOnlyTheSeriesDownloadedByThatPhysicist()
    {
        Pacient patient = TestData.Patient();
        Uzivatel physicist = TestData.Physicist();
        await _database.SeedAsync(
            TestData.Series(patient, "downloaded by Fiala", downloadedBy: physicist),
            TestData.Series(patient, "planned by Fiala", plannedBy: physicist),
            TestData.Series(patient, "not assigned"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(StazeniUzivatelId: physicist.UzivatelID));

        result.Items.Select(item => item.Name).Should().Equal("downloaded by Fiala");
    }

    [Test]
    public async Task Handle_ContouringDoctorFilter_ReturnsOnlyTheSeriesContouredByThatDoctor()
    {
        Pacient patient = TestData.Patient();
        Uzivatel doctor = TestData.Doctor();
        Uzivatel otherDoctor = TestData.Doctor("Černý", "Martin");
        await _database.SeedAsync(
            TestData.Series(patient, "contoured by Dvořáková", contouredBy: doctor),
            TestData.Series(patient, "contoured by Černý", contouredBy: otherDoctor),
            TestData.Series(patient, "not assigned"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(KonturaceUzivatelId: doctor.UzivatelID));

        result.Items.Select(item => item.Name).Should().Equal("contoured by Dvořáková");
    }

    [Test]
    public async Task Handle_TreatmentStartPeriod_IncludesBothBoundaryDaysAndLeavesOutSeriesWithoutStart()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "day before", treatmentStart: s_firstOfDecember.AddDays(-1)),
            TestData.Series(patient, "first day", treatmentStart: s_firstOfDecember),
            TestData.Series(patient, "last day", treatmentStart: s_tenthOfDecember),
            TestData.Series(patient, "day after", treatmentStart: s_tenthOfDecember.AddDays(1)),
            TestData.Series(patient, "no start"));

        PagedResult<SerieListItemDto> result = await HandleAsync(
            new GetSerieListQuery(ZahajeniOd: s_firstOfDecember, ZahajeniDo: s_tenthOfDecember));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("first day", "last day");
    }

    [Test]
    public async Task Handle_TreatmentStartFromOnly_ReturnsEverySeriesStartingOnThatDayOrLater()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "day before", treatmentStart: s_firstOfDecember.AddDays(-1)),
            TestData.Series(patient, "first day", treatmentStart: s_firstOfDecember),
            TestData.Series(patient, "much later", treatmentStart: s_firstOfDecember.AddMonths(3)));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(ZahajeniOd: s_firstOfDecember));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("first day", "much later");
    }

    [Test]
    public async Task Handle_CtSimulationPeriod_IncludesBothBoundaryDays()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "day before", ctSimDate: s_firstOfDecember.AddDays(-1)),
            TestData.Series(patient, "first day", ctSimDate: s_firstOfDecember),
            TestData.Series(patient, "last day", ctSimDate: s_tenthOfDecember),
            TestData.Series(patient, "day after", ctSimDate: s_tenthOfDecember.AddDays(1)),
            TestData.Series(patient, "no simulation"));

        PagedResult<SerieListItemDto> result = await HandleAsync(
            new GetSerieListQuery(CtSimOd: s_firstOfDecember, CtSimDo: s_tenthOfDecember));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("first day", "last day");
    }

    [Test]
    public async Task Handle_ContoursDrawnPeriod_IncludesBothBoundaryDays()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "day before", contoursDrawnOn: s_firstOfDecember.AddDays(-1)),
            TestData.Series(patient, "first day", contoursDrawnOn: s_firstOfDecember),
            TestData.Series(patient, "last day", contoursDrawnOn: s_tenthOfDecember),
            TestData.Series(patient, "day after", contoursDrawnOn: s_tenthOfDecember.AddDays(1)),
            TestData.Series(patient, "not drawn"));

        PagedResult<SerieListItemDto> result = await HandleAsync(
            new GetSerieListQuery(ZakresleniOd: s_firstOfDecember, ZakresleniDo: s_tenthOfDecember));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("first day", "last day");
    }

    [Test]
    public async Task Handle_ContoursDrawnPeriod_TakesTheDayOfTheContouringWhenNoDrawingDateIsRecorded()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "contoured the evening before", contouredAt: s_firstOfDecember.AddDays(-1).ToDateTime(new TimeOnly(23, 59))),
            TestData.Series(patient, "contoured on the first day", contouredAt: s_firstOfDecember.ToDateTime(new TimeOnly(0, 0))),
            TestData.Series(patient, "contoured on the last day", contouredAt: s_tenthOfDecember.ToDateTime(new TimeOnly(23, 59))),
            TestData.Series(patient, "contoured the morning after", contouredAt: s_tenthOfDecember.AddDays(1).ToDateTime(new TimeOnly(0, 0))));

        PagedResult<SerieListItemDto> result = await HandleAsync(
            new GetSerieListQuery(ZakresleniOd: s_firstOfDecember, ZakresleniDo: s_tenthOfDecember));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("contoured on the first day", "contoured on the last day");
    }

    [Test]
    public async Task Handle_ContoursDrawnPeriod_PrefersTheDrawingDateOverTheDayOfTheContouring()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(
                patient,
                "drawn in the period",
                contouredAt: s_firstOfDecember.AddDays(-5).ToDateTime(new TimeOnly(10, 0)),
                contoursDrawnOn: s_firstOfDecember),
            TestData.Series(
                patient,
                "drawn before the period",
                contouredAt: s_firstOfDecember.ToDateTime(new TimeOnly(10, 0)),
                contoursDrawnOn: s_firstOfDecember.AddDays(-5)));

        PagedResult<SerieListItemDto> result = await HandleAsync(
            new GetSerieListQuery(ZakresleniOd: s_firstOfDecember, ZakresleniDo: s_tenthOfDecember));

        result.Items.Select(item => item.Name).Should().BeEquivalentTo("drawn in the period");
    }

    [Test]
    public async Task Handle_WaitingForPlanningRequested_IncludesSeriesThatHaveOnlyTheContouringTime()
    {
        Pacient patient = TestData.Patient();
        DateTime contouredAt = s_firstOfDecember.ToDateTime(new TimeOnly(13, 40));
        await _database.SeedAsync(
            TestData.Series(patient, "contoured", contouredAt: contouredAt),
            TestData.Series(patient, "contoured, planner assigned", contouredAt: contouredAt, plannedBy: TestData.Physicist()),
            TestData.Series(patient, "doctor assigned but not contoured yet", contouredBy: TestData.Doctor()));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(KPlanovani: true));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(new { Name = "contoured", Workflow = new { PlanovatChybi = true } });
    }

    [Test]
    public async Task Handle_WaitingForPlanningRequested_ReturnsSeriesWithContoursDrawnButNoPlanner()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "waiting", contoursDrawnOn: s_firstOfDecember),
            TestData.Series(patient, "planner assigned", contoursDrawnOn: s_firstOfDecember, plannedBy: TestData.Physicist()),
            TestData.Series(patient, "contours not drawn"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(KPlanovani: true));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(new { Name = "waiting", Workflow = new { PlanovatChybi = true } });
    }

    [Test]
    public async Task Handle_UrgentDeadlineRequested_ReturnsTheSeriesWhoseDeadlineIsTodayOrWithinTwoDays()
    {
        Pacient patient = TestData.Patient();
        DateOnly firstSeededStart = Today().AddDays(-7);
        Serie[] seeded = Enumerable.Range(0, 28)
            .Select(offset => TestData.Series(patient, $"start +{offset}", treatmentStart: firstSeededStart.AddDays(offset)))
            .ToArray();
        await _database.SeedAsync([.. seeded]);

        // The handler reads the clock itself, so the call is repeated when midnight passes during it.
        DateOnly today;
        PagedResult<SerieListItemDto> result;
        do
        {
            today = Today();
            result = await HandleAsync(new GetSerieListQuery(PageSize: 100, UrgentOvs: true));
        }
        while (today != Today());

        IEnumerable<string> expected = seeded
            .Where(series => series.OVS >= today && series.OVS <= today.AddDays(2))
            .Select(series => series.Name);
        result.Items.Should().NotBeEmpty();
        result.Items.Select(item => item.Name).Should().BeEquivalentTo(expected);
    }

    [TestCase("nov", "C1")]
    [TestCase("NOVÁK", "C1")]
    [TestCase("marie", "B7")]
    [TestCase("8552", "B7")]
    [TestCase("b7", "B7")]
    public async Task Handle_SearchText_MatchesSurnameFirstNameBirthNumberOrSeriesNameWithoutCase(string search, string expectedSeries)
    {
        await _database.SeedAsync(
            TestData.Series(TestData.Patient(TestData.BirthNumber, "Novák", "Jan"), "C1"),
            TestData.Series(TestData.Patient(TestData.OtherBirthNumber, "Svobodová", "Marie"), "B7"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Search: search));

        result.Items.Select(item => item.Name).Should().Equal(expectedSeries);
        result.TotalCount.Should().Be(1);
    }

    [TestCase("")]
    [TestCase("   ")]
    public async Task Handle_BlankSearchText_ReturnsEverySeries(string search)
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(TestData.Series(patient, "C1"), TestData.Series(patient, "C2"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Search: search));

        result.TotalCount.Should().Be(2);
    }

    [Test]
    public async Task Handle_SearchTextThatMatchesNothing_ReturnsEmptyPage()
    {
        await _database.SeedAsync(TestData.Series(TestData.Patient(), "C1"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Search: "Procházka"));

        result.Items.Should().BeEmpty();
        result.TotalCount.Should().Be(0);
    }

    [TestCase("pacient", false, "Dvořák Petr", "Novák Jan", "Svoboda Karel")]
    [TestCase("pacient", true, "Svoboda Karel", "Novák Jan", "Dvořák Petr")]
    [TestCase("PACIENT", false, "Dvořák Petr", "Novák Jan", "Svoboda Karel")]
    public async Task Handle_SortByPatient_OrdersBySurname(string sortBy, bool descending, string first, string second, string third)
    {
        await _database.SeedAsync(
            TestData.Series(TestData.Patient("9001011234", "Novák", "Jan")),
            TestData.Series(TestData.Patient("7203154321", "Svoboda", "Karel")),
            TestData.Series(TestData.Patient("6512121111", "Dvořák", "Petr")));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(SortBy: sortBy, SortDesc: descending));

        result.Items.Select(item => item.PacientFullName).Should().Equal(first, second, third);
    }

    [Test]
    public async Task Handle_SortKeyTheListDoesNotKnow_FallsBackToNewestFirst()
    {
        await _database.SeedAsync(
            TestData.Series(TestData.Patient("9001011234", "Novák", "Jan"), "older", createdAt: s_createdAt),
            TestData.Series(TestData.Patient("6512121111", "Dvořák", "Petr"), "newer", createdAt: s_createdAt.AddDays(1)));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(SortBy: "poznamka"));

        result.Items.Select(item => item.Name).Should().Equal("newer", "older");
    }

    [Test]
    public async Task Handle_SecondPage_ReturnsTheNextSeriesAndTheCountOfAllMatches()
    {
        Pacient patient = TestData.Patient();
        object[] series = Enumerable.Range(1, 5)
            .Select(number => (object)TestData.Series(patient, $"C{number}", createdAt: s_createdAt.AddDays(number)))
            .ToArray();
        await _database.SeedAsync(series);

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Page: 2, PageSize: 2));

        result.Items.Select(item => item.Name).Should().Equal("C3", "C2");
        result.Should().BeEquivalentTo(new { TotalCount = 5, Page = 2, PageSize = 2 });
    }

    [Test]
    public async Task Handle_PageBehindTheLastOne_ReturnsNoItemsButTheTotalCount()
    {
        await _database.SeedAsync(TestData.Series(TestData.Patient(), "C1"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Page: 3, PageSize: 25));

        result.Items.Should().BeEmpty();
        result.TotalCount.Should().Be(1);
    }

    [Test]
    public async Task Handle_ListedSeries_CarriesThePatientTheDeadlineAndTheWorkflow()
    {
        Uzivatel doctor = TestData.Doctor();
        Serie series = TestData.Series(
            TestData.Patient(),
            "C1",
            ctSimDate: new DateOnly(2026, 11, 23),
            contouredBy: doctor,
            contouredAt: new DateTime(2026, 11, 25, 13, 40, 0, DateTimeKind.Utc),
            treatmentStart: new DateOnly(2026, 12, 7));
        await _database.SeedAsync(series);

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery());

        SerieListItemDto item = result.Items.Should().ContainSingle().Subject;
        item.Should().BeEquivalentTo(new
        {
            series.SerieID,
            series.PacientID,
            RodneCislo = TestData.BirthNumber,
            PacientFullName = "Novák Jan",
            Name = "C1",
            CtSimDatum = new DateOnly(2026, 11, 23),
            ZahajeniDatum = new DateOnly(2026, 12, 7),
            OVS = new DateOnly(2026, 12, 4),
            ZakresleniDatum = new DateOnly(2026, 11, 25),
        });
        item.Workflow.Should().BeEquivalentTo(new { CompletedSteps = 2, TotalSteps = 4, ZakresleniChybi = false, PlanovatChybi = true });
        item.Workflow.Step3Konturace.Uzivatel.Should().Be(new UzivatelRefDto(doctor.UzivatelID, "Dvořáková Eva", UzivatelRole.Lekar));
    }

    [TestCase("zahajeniDatum")]
    [TestCase("zahajenidatum")]
    [TestCase("ZAHAJENIDATUM")]
    public async Task Handle_SortedByTreatmentStart_ReturnsTheEarliestStartFirstWhateverTheLetterCase(string sortBy)
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "C2", treatmentStart: s_tenthOfDecember, createdAt: s_createdAt.AddDays(2)),
            TestData.Series(patient, "C1", treatmentStart: s_firstOfDecember, createdAt: s_createdAt.AddDays(1)));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(SortBy: sortBy));

        result.Items.Select(item => item.Name).Should().Equal("C1", "C2");
    }

    [Test]
    public async Task Handle_SortedByTreatmentStartDescending_ReturnsTheLatestStartFirst()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "C1", treatmentStart: s_firstOfDecember, createdAt: s_createdAt.AddDays(2)),
            TestData.Series(patient, "C2", treatmentStart: s_tenthOfDecember, createdAt: s_createdAt.AddDays(1)));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(SortBy: "zahajeniDatum", SortDesc: true));

        result.Items.Select(item => item.Name).Should().Equal("C2", "C1");
    }

    [TestCase(0)]
    [TestCase(-3)]
    public async Task Handle_PageBelowOne_ReturnsTheFirstPage(int page)
    {
        await _database.SeedAsync(TestData.Series(TestData.Patient(), "C1"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(Page: page));

        result.Page.Should().Be(1);
        result.Items.Should().ContainSingle();
    }

    [TestCase(0, 1)]
    [TestCase(100000, Paging.MaxPageSize)]
    public async Task Handle_PageSizeOutOfRange_IsBroughtIntoTheAllowedRange(int requested, int expected)
    {
        await _database.SeedAsync(TestData.Series(TestData.Patient(), "C1"));

        PagedResult<SerieListItemDto> result = await HandleAsync(new GetSerieListQuery(PageSize: requested));

        result.PageSize.Should().Be(expected);
        result.Items.Should().ContainSingle();
    }

    private async Task SeedCurrentArchivedAndDeletedAsync()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "current"),
            TestData.Series(patient, "archived", isArchived: true),
            TestData.Series(patient, "deleted", isDeleted: true));
    }

    private async Task<PagedResult<SerieListItemDto>> HandleAsync(GetSerieListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetSerieListHandler(db).Handle(query, CancellationToken.None);
    }

    private static DateOnly Today() => DateOnly.FromDateTime(DateTime.Today);
}
