using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class GetPlanStatisticsHandlerTests
{
    private const string Imrt = "IMRT";
    private const string Vmat = "VMAT";

    private static readonly DateOnly s_firstOfDecember = new(2026, 12, 1);
    private static readonly DateOnly s_tenthOfDecember = new(2026, 12, 10);

    private TestDatabase _database = null!;
    private Pacient _patient = null!;
    private Technika _imrt = null!;
    private Technika _vmat = null!;
    private Uzivatel _fiala = null!;
    private Uzivatel _horak = null!;
    private Uzivatel _doctor = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _patient = TestData.Patient();
        _imrt = TestData.Technique(Imrt);
        _vmat = TestData.Technique(Vmat);
        _fiala = TestData.Physicist("Fiala", "Petr");
        _horak = TestData.Physicist("Horák", "Tomáš");
        _doctor = TestData.Doctor("Dvořáková", "Eva");
        await _database.SeedAsync(_patient, _vmat, _imrt, _horak, _fiala, _doctor);
    }

    [Test]
    public async Task Handle_NoSeries_ReturnsTheActiveTechniquesAsColumnsWithoutRowsAndTotal()
    {
        await _database.SeedAsync(TestData.Technique("Kobalt", isActive: false));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Techniky.Should().Equal(Imrt, Vmat);
        statistics.Rows.Should().BeEmpty();
        statistics.Total.Should().BeNull();
    }

    [Test]
    public async Task Handle_SeriesOfSeveralPhysicists_CountsThemPerPlanningPhysicistAndTechniqueOrderedByName()
    {
        await _database.SeedAsync(
            TestData.Course(TestData.Series(_patient, "C1", plannedBy: _horak), "C1.1", technique: _vmat),
            TestData.Course(TestData.Series(_patient, "C2", plannedBy: _fiala), "C2.1", technique: _imrt),
            TestData.Course(TestData.Series(_patient, "C3", plannedBy: _fiala), "C3.1", technique: _vmat),
            TestData.Course(TestData.Series(_patient, "C4", plannedBy: _fiala), "C4.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEquivalentTo(
            [Row("Fiala Petr", imrt: 2, vmat: 1, unfilled: 0, total: 3), Row("Horák Tomáš", imrt: 0, vmat: 1, unfilled: 0, total: 1)],
            options => options.WithStrictOrdering());
    }

    [Test]
    public async Task Handle_SeriesOfSeveralPhysicists_AddsTotalRowThatSumsEveryColumn()
    {
        await _database.SeedAsync(
            TestData.Course(TestData.Series(_patient, "C1", plannedBy: _horak), "C1.1", technique: _vmat),
            TestData.Course(TestData.Series(_patient, "C2", plannedBy: _fiala), "C2.1", technique: _imrt),
            TestData.Course(TestData.Series(_patient, "C3", plannedBy: _fiala), "C3.1", technique: _vmat),
            TestData.Series(_patient, "C4", plannedBy: _fiala));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Total.Should().BeEquivalentTo(Row("Celkem", imrt: 1, vmat: 2, unfilled: 1, total: 4));
    }

    [Test]
    public async Task Handle_SeriesWithoutPlanner_BelongsToThePhysicistWhoDownloadedIt()
    {
        await _database.SeedAsync(TestData.Course(TestData.Series(_patient, "C1", downloadedBy: _horak), "C1.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEquivalentTo([Row("Horák Tomáš", imrt: 1, vmat: 0, unfilled: 0, total: 1)]);
    }

    [Test]
    public async Task Handle_SeriesWithPlannerAndAnotherDownloader_BelongsOnlyToThePlanner()
    {
        await _database.SeedAsync(
            TestData.Course(TestData.Series(_patient, "C1", downloadedBy: _horak, plannedBy: _fiala), "C1.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEquivalentTo([Row("Fiala Petr", imrt: 1, vmat: 0, unfilled: 0, total: 1)]);
    }

    [Test]
    public async Task Handle_SeriesWithoutAnyPhysicist_IsLeftOut()
    {
        await _database.SeedAsync(TestData.Course(TestData.Series(_patient, "C1", contouredBy: _doctor), "C1.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEmpty();
        statistics.Total.Should().BeNull();
    }

    [Test]
    public async Task Handle_SeriesWithoutCourseThatHasTechnique_IsCountedAsNotFilledIn()
    {
        await _database.SeedAsync(
            TestData.Series(_patient, "C1", plannedBy: _fiala),
            TestData.Course(TestData.Series(_patient, "C2", plannedBy: _fiala), "C2.1"));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEquivalentTo([Row("Fiala Petr", imrt: 0, vmat: 0, unfilled: 2, total: 2)]);
    }

    [Test]
    public async Task Handle_SeveralCoursesOfOneSeriesWithTheSameTechnique_CountTheSeriesOnce()
    {
        Serie series = TestData.Series(_patient, "C1", plannedBy: _fiala);
        await _database.SeedAsync(
            TestData.Course(series, "C1.1", technique: _imrt),
            TestData.Course(series, "C1.2", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEquivalentTo([Row("Fiala Petr", imrt: 1, vmat: 0, unfilled: 0, total: 1)]);
    }

    [Test]
    public async Task Handle_DeletedCourse_DoesNotCountItsTechnique()
    {
        Serie series = TestData.Series(_patient, "C1", plannedBy: _fiala);
        await _database.SeedAsync(
            TestData.Course(series, "C1.1", technique: _imrt),
            TestData.Course(series, "C1.2", technique: _vmat, isActive: false));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEquivalentTo([Row("Fiala Petr", imrt: 1, vmat: 0, unfilled: 0, total: 1)]);
    }

    [Test]
    public async Task Handle_DeletedSeries_IsLeftOut()
    {
        await _database.SeedAsync(
            TestData.Course(TestData.Series(_patient, "C1", plannedBy: _fiala), "C1.1", technique: _imrt),
            TestData.Course(TestData.Series(_patient, "C2", plannedBy: _fiala, isDeleted: true), "C2.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEquivalentTo([Row("Fiala Petr", imrt: 1, vmat: 0, unfilled: 0, total: 1)]);
    }

    [Test]
    public async Task Handle_PlannerIsNotAPhysicist_IsLeftOutOfThePhysicistTable()
    {
        await _database.SeedAsync(TestData.Course(TestData.Series(_patient, "C1", plannedBy: _doctor), "C1.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Rows.Should().BeEmpty();
    }

    [Test]
    public async Task Handle_DoctorsRequested_CountsSeriesPerContouringDoctor()
    {
        await _database.SeedAsync(
            TestData.Course(TestData.Series(_patient, "C1", contouredBy: _doctor, plannedBy: _fiala), "C1.1", technique: _imrt),
            TestData.Course(TestData.Series(_patient, "C2", contouredBy: _doctor), "C2.1", technique: _vmat),
            TestData.Course(TestData.Series(_patient, "C3", plannedBy: _fiala), "C3.1", technique: _vmat));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery(Typ: PlanStatisticsTyp.Lekari));

        statistics.Rows.Should().BeEquivalentTo([Row("Dvořáková Eva", imrt: 1, vmat: 1, unfilled: 0, total: 2)]);
    }

    [Test]
    public async Task Handle_DoctorsRequestedAndContouringWorkerIsPhysicist_IsLeftOut()
    {
        await _database.SeedAsync(TestData.Course(TestData.Series(_patient, "C1", contouredBy: _fiala), "C1.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery(Typ: PlanStatisticsTyp.Lekari));

        statistics.Rows.Should().BeEmpty();
    }

    [Test]
    public async Task Handle_TreatmentStartPeriod_CountsOnlySeriesStartingInIt()
    {
        await _database.SeedAsync(
            TestData.Course(TestData.Series(_patient, "day before", plannedBy: _fiala, treatmentStart: s_firstOfDecember.AddDays(-1)), "C1.1", technique: _imrt),
            TestData.Course(TestData.Series(_patient, "first day", plannedBy: _fiala, treatmentStart: s_firstOfDecember), "C2.1", technique: _imrt),
            TestData.Course(TestData.Series(_patient, "last day", plannedBy: _fiala, treatmentStart: s_tenthOfDecember), "C3.1", technique: _vmat),
            TestData.Course(TestData.Series(_patient, "day after", plannedBy: _fiala, treatmentStart: s_tenthOfDecember.AddDays(1)), "C4.1", technique: _vmat),
            TestData.Course(TestData.Series(_patient, "no start", plannedBy: _fiala), "C5.1", technique: _vmat));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery(s_firstOfDecember, s_tenthOfDecember));

        statistics.Rows.Should().BeEquivalentTo([Row("Fiala Petr", imrt: 1, vmat: 1, unfilled: 0, total: 2)]);
    }

    [Test]
    public async Task Handle_TwoActiveTechniquesShareName_ShowsOneColumnAndCountsBoth()
    {
        Technika secondImrt = TestData.Technique(Imrt);
        await _database.SeedAsync(
            secondImrt,
            TestData.Course(TestData.Series(_patient, "C1", plannedBy: _fiala), "C1.1", technique: _imrt),
            TestData.Course(TestData.Series(_patient, "C2", plannedBy: _fiala), "C2.1", technique: secondImrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Techniky.Should().Equal(Imrt, Vmat);
        statistics.Rows.Should().BeEquivalentTo([Row("Fiala Petr", imrt: 2, vmat: 0, unfilled: 0, total: 2)]);
    }

    [Test]
    public async Task Handle_SeriesPlannedWithTechniqueThatIsNoLongerActive_StillCountsItInItsOwnColumn()
    {
        Technika cobalt = TestData.Technique("Kobalt", isActive: false);
        await _database.SeedAsync(
            cobalt,
            TestData.Course(TestData.Series(_patient, "C1", plannedBy: _fiala), "C1.1", technique: cobalt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Techniky.Should().Equal(Imrt, "Kobalt", Vmat);
        statistics.Rows.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            Jmeno = "Fiala Petr",
            TechnikyCounts = new Dictionary<string, int> { [Imrt] = 0, ["Kobalt"] = 1, [Vmat] = 0 },
            Nevyplneno = 0,
            Celkem = 1,
        });
        statistics.Total!.TechnikyCounts["Kobalt"].Should().Be(1);
    }

    [Test]
    public async Task Handle_TechniqueThatIsNoLongerActiveAndWasNotUsed_GetsNoColumn()
    {
        await _database.SeedAsync(
            TestData.Technique("Kobalt", isActive: false),
            TestData.Course(TestData.Series(_patient, "C1", plannedBy: _fiala), "C1.1", technique: _imrt));

        PlanStatisticsDto statistics = await HandleAsync(new GetPlanStatisticsQuery());

        statistics.Techniky.Should().Equal(Imrt, Vmat);
    }

    private async Task<PlanStatisticsDto> HandleAsync(GetPlanStatisticsQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetPlanStatisticsHandler(db).Handle(query, CancellationToken.None);
    }

    private static PlanStatRow Row(string name, int imrt, int vmat, int unfilled, int total) =>
        new(name, new Dictionary<string, int> { [Imrt] = imrt, [Vmat] = vmat }, unfilled, total);
}
