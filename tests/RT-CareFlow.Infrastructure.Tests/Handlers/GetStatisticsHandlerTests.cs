using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class GetStatisticsHandlerTests
{
    private static readonly DateOnly s_firstOfDecember = new(2026, 12, 1);
    private static readonly DateOnly s_tenthOfDecember = new(2026, 12, 10);

    private TestDatabase _database = null!;
    private Pacient _patient = null!;

    [SetUp]
    public void SetUp()
    {
        _database = new TestDatabase();
        _patient = TestData.Patient();
    }

    [Test]
    public async Task Handle_NoData_ReturnsFourEmptyStatistics()
    {
        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Pristroje.Should().BeEmpty();
        statistics.Lokality.Should().BeEmpty();
        statistics.Fyzici.Should().BeEmpty();
        statistics.Lekari.Should().BeEmpty();
    }

    [Test]
    public async Task Handle_ActiveCourses_AreCountedPerAcceleratorFromTheMostUsed()
    {
        Serie series = TestData.Series(_patient);
        Urychlovac firstAccelerator = TestData.Accelerator("LU1");
        Urychlovac secondAccelerator = TestData.Accelerator("LU2");
        await _database.SeedAsync(
            TestData.Course(series, "C1.1", accelerator: firstAccelerator),
            TestData.Course(series, "C1.2", accelerator: secondAccelerator),
            TestData.Course(series, "C1.3", accelerator: secondAccelerator),
            TestData.Course(series, "C1.4"));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Pristroje.Should().Equal(new StatItem("LU2", 2), new StatItem("LU1", 1));
    }

    [Test]
    public async Task Handle_ActiveCourses_AreCountedPerLocationFromTheMostUsed()
    {
        Serie series = TestData.Series(_patient);
        Lokalita prostate = TestData.Location("pánev - prostata");
        Lokalita brain = TestData.Location("hlava - mozek");
        await _database.SeedAsync(
            TestData.Course(series, "C1.1", location: brain),
            TestData.Course(series, "C1.2", location: prostate),
            TestData.Course(series, "C1.3", location: prostate),
            TestData.Course(series, "C1.4"));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Lokality.Should().Equal(new StatItem("pánev - prostata", 2), new StatItem("hlava - mozek", 1));
    }

    [Test]
    public async Task Handle_DeletedCoursesAndCoursesOfDeletedSeries_AreNotCounted()
    {
        Urychlovac accelerator = TestData.Accelerator("LU1");
        Lokalita location = TestData.Location("pánev - prostata");
        Serie series = TestData.Series(_patient, "C1");
        Serie deletedSeries = TestData.Series(_patient, "C2", isDeleted: true);
        await _database.SeedAsync(
            TestData.Course(series, "C1.1", location, accelerator: accelerator),
            TestData.Course(series, "C1.2", location, accelerator: accelerator, isActive: false),
            TestData.Course(deletedSeries, "C2.1", location, accelerator: accelerator));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Pristroje.Should().Equal(new StatItem("LU1", 1));
        statistics.Lokality.Should().Equal(new StatItem("pánev - prostata", 1));
    }

    [Test]
    public async Task Handle_Physicists_AreCountedByTheDistinctSeriesTheyDownloadedOrPlanned()
    {
        Uzivatel fiala = TestData.Physicist("Fiala", "Petr");
        Uzivatel horak = TestData.Physicist("Horák", "Tomáš");
        await _database.SeedAsync(
            TestData.Series(_patient, "C1", downloadedBy: fiala, plannedBy: fiala),
            TestData.Series(_patient, "C2", downloadedBy: horak, plannedBy: fiala),
            TestData.Series(_patient, "C3", plannedBy: fiala),
            TestData.Series(_patient, "C4", downloadedBy: horak),
            TestData.Series(_patient, "C5"));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Fyzici.Should().Equal(new StatItem("Fiala Petr", 3), new StatItem("Horák Tomáš", 2));
    }

    [Test]
    public async Task Handle_Doctors_AreCountedByTheSeriesTheyContoured()
    {
        Uzivatel dvorakova = TestData.Doctor("Dvořáková", "Eva");
        Uzivatel cerny = TestData.Doctor("Černý", "Martin");
        await _database.SeedAsync(
            TestData.Series(_patient, "C1", contouredBy: dvorakova),
            TestData.Series(_patient, "C2", contouredBy: dvorakova),
            TestData.Series(_patient, "C3", contouredBy: cerny),
            TestData.Series(_patient, "C4"));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Lekari.Should().Equal(new StatItem("Dvořáková Eva", 2), new StatItem("Černý Martin", 1));
    }

    [Test]
    public async Task Handle_WorkerRecordedInStepOfTheOtherProfession_IsNotCounted()
    {
        Uzivatel physicist = TestData.Physicist();
        Uzivatel doctor = TestData.Doctor();
        await _database.SeedAsync(TestData.Series(_patient, "C1", downloadedBy: doctor, contouredBy: physicist));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Fyzici.Should().BeEmpty();
        statistics.Lekari.Should().BeEmpty();
    }

    [Test]
    public async Task Handle_DeletedSeries_AreNotCountedForWorkers()
    {
        Uzivatel physicist = TestData.Physicist();
        Uzivatel doctor = TestData.Doctor();
        await _database.SeedAsync(
            TestData.Series(_patient, "C1", downloadedBy: physicist, contouredBy: doctor),
            TestData.Series(_patient, "C2", downloadedBy: physicist, contouredBy: doctor, isDeleted: true));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Fyzici.Should().Equal(new StatItem("Fiala Petr", 1));
        statistics.Lekari.Should().Equal(new StatItem("Dvořáková Eva", 1));
    }

    [Test]
    public async Task Handle_ArchivedSeries_AreStillCounted()
    {
        Uzivatel physicist = TestData.Physicist();
        Serie archived = TestData.Series(_patient, "C1", plannedBy: physicist, isArchived: true);
        await _database.SeedAsync(TestData.Course(archived, "C1.1", accelerator: TestData.Accelerator("LU1")));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery());

        statistics.Pristroje.Should().Equal(new StatItem("LU1", 1));
        statistics.Fyzici.Should().Equal(new StatItem("Fiala Petr", 1));
    }

    [Test]
    public async Task Handle_TreatmentStartPeriod_CountsOnlyCoursesOfSeriesStartingInIt()
    {
        Urychlovac accelerator = TestData.Accelerator("LU1");
        Lokalita location = TestData.Location("pánev - prostata");
        await _database.SeedAsync(
            TestData.Course(TestData.Series(_patient, "day before", treatmentStart: s_firstOfDecember.AddDays(-1)), "C1.1", location, accelerator: accelerator),
            TestData.Course(TestData.Series(_patient, "first day", treatmentStart: s_firstOfDecember), "C2.1", location, accelerator: accelerator),
            TestData.Course(TestData.Series(_patient, "last day", treatmentStart: s_tenthOfDecember), "C3.1", location, accelerator: accelerator),
            TestData.Course(TestData.Series(_patient, "day after", treatmentStart: s_tenthOfDecember.AddDays(1)), "C4.1", location, accelerator: accelerator),
            TestData.Course(TestData.Series(_patient, "no start"), "C5.1", location, accelerator: accelerator));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery(s_firstOfDecember, s_tenthOfDecember));

        statistics.Pristroje.Should().Equal(new StatItem("LU1", 2));
        statistics.Lokality.Should().Equal(new StatItem("pánev - prostata", 2));
    }

    [Test]
    public async Task Handle_TreatmentStartPeriod_CountsOnlySeriesStartingInItForWorkers()
    {
        Uzivatel physicist = TestData.Physicist();
        Uzivatel doctor = TestData.Doctor();
        await _database.SeedAsync(
            TestData.Series(_patient, "day before", downloadedBy: physicist, contouredBy: doctor, treatmentStart: s_firstOfDecember.AddDays(-1)),
            TestData.Series(_patient, "first day", downloadedBy: physicist, contouredBy: doctor, treatmentStart: s_firstOfDecember),
            TestData.Series(_patient, "last day", downloadedBy: physicist, contouredBy: doctor, treatmentStart: s_tenthOfDecember),
            TestData.Series(_patient, "day after", downloadedBy: physicist, contouredBy: doctor, treatmentStart: s_tenthOfDecember.AddDays(1)),
            TestData.Series(_patient, "no start", downloadedBy: physicist, contouredBy: doctor));

        StatisticsDto statistics = await HandleAsync(new GetStatisticsQuery(s_firstOfDecember, s_tenthOfDecember));

        statistics.Fyzici.Should().Equal(new StatItem("Fiala Petr", 2));
        statistics.Lekari.Should().Equal(new StatItem("Dvořáková Eva", 2));
    }

    private async Task<StatisticsDto> HandleAsync(GetStatisticsQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetStatisticsHandler(db).Handle(query, CancellationToken.None);
    }
}
