using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class GetSerieDetailHandlerTests
{
    private const int UnknownId = 9999;

    private static readonly DateTime s_downloadedAt = new(2026, 11, 24, 8, 15, 0, DateTimeKind.Utc);

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task Handle_ExistingSeries_ReturnsItWithThePatientAndTheDeadline()
    {
        Serie series = TestData.Series(TestData.Patient(), "C1", treatmentStart: new DateOnly(2026, 11, 30), note: "bolus 5 mm");
        await _database.SeedAsync(series);

        SerieDetailDto? detail = await HandleAsync(series.SerieID);

        detail.Should().BeEquivalentTo(new
        {
            series.SerieID,
            series.PacientID,
            RodneCislo = TestData.BirthNumber,
            PacientFullName = "Novák Jan",
            Name = "C1",
            ZahajeniDatum = new DateOnly(2026, 11, 30),
            OVS = new DateOnly(2026, 11, 27),
            Note = "bolus 5 mm",
            Archivovano = false,
            Odstraneno = false,
        });
    }

    [Test]
    public async Task Handle_SeriesWithAssignedWorkers_NamesThemInTheWorkflow()
    {
        Uzivatel physicist = TestData.Physicist();
        Serie series = TestData.Series(TestData.Patient(), downloadedBy: physicist, downloadedAt: s_downloadedAt);
        await _database.SeedAsync(series);

        SerieDetailDto? detail = await HandleAsync(series.SerieID);

        detail!.Workflow.Step2Stazeni.Should().Be(
            new WorkflowUserStepDto(true, new UzivatelRefDto(physicist.UzivatelID, "Fiala Petr", UzivatelRole.Fyzik), s_downloadedAt));
        detail.Workflow.CompletedSteps.Should().Be(1);
    }

    [Test]
    public async Task Handle_SeriesWithRecordedTreatmentStart_NamesWhoRecordedItAndWhen()
    {
        Uzivatel doctor = TestData.Doctor();
        var recordedAt = new DateTime(2026, 11, 30, 7, 30, 0, DateTimeKind.Unspecified);
        Serie series = TestData.Series(
            TestData.Patient(), treatmentStart: new DateOnly(2026, 11, 30), treatmentStartedBy: doctor, treatmentStartRecordedAt: recordedAt);
        await _database.SeedAsync(series);

        SerieDetailDto? detail = await HandleAsync(series.SerieID);

        detail!.Workflow.StepZahajeni.Should().Be(new WorkflowDateStepDto(true, new DateOnly(2026, 11, 30))
        {
            Uzivatel = new UzivatelRefDto(doctor.UzivatelID, "Dvořáková Eva", UzivatelRole.Lekar),
            DatumCas = recordedAt,
        });
    }

    [Test]
    public async Task Handle_SeriesWithOnlyTheContouringRecorded_ReportsTheDayOfTheContouringAsTheDrawingDate()
    {
        Serie series = TestData.Series(TestData.Patient(), contouredBy: TestData.Doctor(), contouredAt: new DateTime(2026, 11, 25, 13, 40, 0, DateTimeKind.Unspecified));
        await _database.SeedAsync(series);

        SerieDetailDto? detail = await HandleAsync(series.SerieID);

        detail!.ZakresleniDatum.Should().Be(new DateOnly(2026, 11, 25));
        detail.Workflow.Step4Zakresleni.Should().Be(new WorkflowDateStepDto(true, new DateOnly(2026, 11, 25)));
    }

    [Test]
    public async Task Handle_SeriesWithCourses_ListsTheActiveCoursesWithTheirCodebookNames()
    {
        Serie series = TestData.Series(TestData.Patient(), "C1");
        Kurz active = TestData.Course(series, "C1.1", TestData.Location("pánev - prostata"), TestData.Technique("IMRT"), TestData.Accelerator("LU2"), isPlanned: true);
        Kurz deleted = TestData.Course(series, "C1.2", isActive: false);
        await _database.SeedAsync(active, deleted);

        SerieDetailDto? detail = await HandleAsync(series.SerieID);

        detail!.Kurzy.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            active.KurzID,
            Name = "C1.1",
            LokalitaName = "pánev - prostata",
            TechnikaName = "IMRT",
            UrychlovacName = "LU2",
            Naplanovano = true,
            Overeno = false,
        });
    }

    [Test]
    public async Task Handle_UnknownSeries_ReturnsNothing()
    {
        SerieDetailDto? detail = await HandleAsync(UnknownId);

        detail.Should().BeNull();
    }

    private async Task<SerieDetailDto?> HandleAsync(int seriesId)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetSerieDetailHandler(db).Handle(new GetSerieDetailQuery(seriesId), CancellationToken.None);
    }
}
