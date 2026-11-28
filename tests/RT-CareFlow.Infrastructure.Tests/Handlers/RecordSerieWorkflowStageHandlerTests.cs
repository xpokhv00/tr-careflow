using System.Globalization;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class RecordSerieWorkflowStageHandlerTests
{
    private const int UnknownId = 9999;

    /// <summary>A winter morning: 09:05 UTC is 10:05 in Prague.</summary>
    private static readonly DateTimeOffset s_now = new(2026, 11, 27, 9, 5, 0, TimeSpan.Zero);
    private static readonly DateTime s_nowInPrague = new(2026, 11, 27, 10, 5, 0, DateTimeKind.Unspecified);
    private static readonly DateOnly s_todayInPrague = new(2026, 11, 27);

    private static readonly DateTime s_earlier = new(2026, 11, 24, 8, 15, 0, DateTimeKind.Unspecified);
    private static readonly DateTime s_plannedAt = new(2026, 11, 30, 14, 0, 0, DateTimeKind.Unspecified);

    private TestDatabase _database = null!;
    private Mock<ICurrentUserService> _currentUser = null!;
    private Mock<TimeProvider> _clock = null!;
    private Uzivatel _physicist = null!;
    private Uzivatel _otherPhysicist = null!;
    private Uzivatel _doctor = null!;
    private Pacient _patient = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _currentUser = new Mock<ICurrentUserService>();
        _clock = new Mock<TimeProvider>();
        _clock.Setup(clock => clock.GetUtcNow()).Returns(s_now);
        _physicist = TestData.Physicist();
        _otherPhysicist = TestData.Physicist("Horák", "Tomáš", "tomas.horak@nemocnice.example");
        _doctor = TestData.Doctor();
        _patient = TestData.Patient();
        await _database.SeedAsync(_patient, _physicist, _otherPhysicist, _doctor);
    }

    [Test]
    public async Task Handle_DownloadRecordedByAPhysicist_StampsTheWorkerAndThePragueTime()
    {
        Serie series = await SeedSeriesAsync();
        SignInAs(UzivatelRole.Fyzik);

        await HandleAsync(series, SerieWorkflowStage.Stazeni, _physicist);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new { StazeniUzivatelID = (int?)_physicist.UzivatelID, StazenoDatumCas = (DateTime?)s_nowInPrague });
    }

    [Test]
    public async Task Handle_DownloadAlreadyRecorded_KeepsTheFirstRecord()
    {
        Serie series = await SeedSeriesAsync(TestData.Series(_patient, downloadedBy: _physicist, downloadedAt: s_earlier));
        SignInAs(UzivatelRole.Fyzik);

        await HandleAsync(series, SerieWorkflowStage.Stazeni, _otherPhysicist);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new { StazeniUzivatelID = (int?)_physicist.UzivatelID, StazenoDatumCas = (DateTime?)s_earlier });
        stored.ZmenenoKym.Should().BeNull("nothing was saved");
    }

    [Test]
    public async Task Handle_DownloadAssignedButNotDoneYet_IsRecordedForTheWorkerWhoDidIt()
    {
        Serie series = await SeedSeriesAsync(TestData.Series(_patient, downloadedBy: _physicist));
        SignInAs(UzivatelRole.Fyzik);

        await HandleAsync(series, SerieWorkflowStage.Stazeni, _otherPhysicist);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new { StazeniUzivatelID = (int?)_otherPhysicist.UzivatelID, StazenoDatumCas = (DateTime?)s_nowInPrague });
    }

    [Test]
    public async Task Handle_DrawingRecordedByADoctor_StampsTheContouringAndTheDrawingDate()
    {
        Serie series = await SeedSeriesAsync();
        SignInAs(UzivatelRole.Lekar);

        await HandleAsync(series, SerieWorkflowStage.Zakresleni, _doctor);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new
        {
            KonturaceUzivatelID = (int?)_doctor.UzivatelID,
            KonturaceDatumCas = (DateTime?)s_nowInPrague,
            ZakresleniDatum = (DateOnly?)s_todayInPrague,
        });
    }

    [Test]
    public async Task Handle_ContoursAlreadyDrawn_KeepsTheFirstRecord()
    {
        Serie series = await SeedSeriesAsync(TestData.Series(_patient, contoursDrawnOn: new DateOnly(2026, 11, 26)));
        SignInAs(UzivatelRole.Lekar);

        await HandleAsync(series, SerieWorkflowStage.Zakresleni, _doctor);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new
        {
            KonturaceUzivatelID = (int?)null,
            KonturaceDatumCas = (DateTime?)null,
            ZakresleniDatum = (DateOnly?)new DateOnly(2026, 11, 26),
        });
    }

    [Test]
    public async Task Handle_SeriesWithOnlyTheOlderContouringRecord_CountsAsDrawnAndIsKept()
    {
        Serie series = await SeedSeriesAsync(TestData.Series(_patient, contouredBy: _doctor, contouredAt: s_earlier));
        SignInAs(UzivatelRole.Lekar);

        await HandleAsync(series, SerieWorkflowStage.Zakresleni, _doctor);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new { KonturaceDatumCas = (DateTime?)s_earlier, ZakresleniDatum = (DateOnly?)null });
    }

    [Test]
    public async Task Handle_PlanningRecordedByAPhysicist_StoresTheWorkerAndTheGivenTime()
    {
        Serie series = await SeedSeriesAsync();
        SignInAs(UzivatelRole.Fyzik);

        await HandleAsync(series, SerieWorkflowStage.Planovani, _physicist, s_plannedAt);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new { PlanovaniUzivatelID = (int?)_physicist.UzivatelID, PlanovaniDatumCas = (DateTime?)s_plannedAt });
    }

    [Test]
    public async Task Handle_PlanningRecordedAgain_ReplacesThePlanningRecordedBefore()
    {
        Serie series = await SeedSeriesAsync(TestData.Series(_patient, plannedBy: _physicist, plannedAt: s_earlier));
        SignInAs(UzivatelRole.Fyzik);

        await HandleAsync(series, SerieWorkflowStage.Planovani, _otherPhysicist, s_plannedAt);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new { PlanovaniUzivatelID = (int?)_otherPhysicist.UzivatelID, PlanovaniDatumCas = (DateTime?)s_plannedAt });
    }

    [Test]
    public async Task Handle_TreatmentStartRecordedByAUserWithoutRole_StampsTheWorkerTheTimeAndTheDate()
    {
        Serie series = await SeedSeriesAsync();

        await HandleAsync(series, SerieWorkflowStage.Zahajeni, _doctor);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new
        {
            ZahajeniUzivatelID = (int?)_doctor.UzivatelID,
            ZahajeniDatumCas = (DateTime?)s_nowInPrague,
            ZahajeniDatum = (DateOnly?)s_todayInPrague,
        });
    }

    [Test]
    public async Task Handle_TreatmentStartDateAlreadySet_KeepsItAndRecordsNobody()
    {
        Serie series = await SeedSeriesAsync(TestData.Series(_patient, treatmentStart: new DateOnly(2026, 12, 7)));

        await HandleAsync(series, SerieWorkflowStage.Zahajeni, _doctor);

        Serie stored = await StoredSeriesAsync();
        stored.Should().BeEquivalentTo(new
        {
            ZahajeniUzivatelID = (int?)null,
            ZahajeniDatumCas = (DateTime?)null,
            ZahajeniDatum = (DateOnly?)new DateOnly(2026, 12, 7),
        });
    }

    [TestCase("2026-11-27T22:59:59Z", "2026-11-27", Description = "winter time: one minute before midnight in Prague")]
    [TestCase("2026-11-27T23:00:00Z", "2026-11-28", Description = "winter time: midnight in Prague")]
    [TestCase("2026-06-30T21:59:59Z", "2026-06-30", Description = "summer time: one minute before midnight in Prague")]
    [TestCase("2026-06-30T22:00:00Z", "2026-07-01", Description = "summer time: midnight in Prague")]
    public async Task Handle_StageRecordedAroundMidnight_TakesTheDayInPrague(string utcNow, string expectedDay)
    {
        _clock.Setup(clock => clock.GetUtcNow()).Returns(DateTimeOffset.Parse(utcNow, CultureInfo.InvariantCulture));
        Serie series = await SeedSeriesAsync();

        await HandleAsync(series, SerieWorkflowStage.Zahajeni, _doctor);

        Serie stored = await StoredSeriesAsync();
        stored.ZahajeniDatum.Should().Be(DateOnly.ParseExact(expectedDay, "yyyy-MM-dd", CultureInfo.InvariantCulture));
        DateOnly.FromDateTime(stored.ZahajeniDatumCas!.Value).Should().Be(stored.ZahajeniDatum);
    }

    [TestCase(SerieWorkflowStage.Stazeni)]
    [TestCase(SerieWorkflowStage.Planovani)]
    public async Task Handle_PhysicistStageRecordedByADoctor_IsForbiddenAndChangesNothing(SerieWorkflowStage stage)
    {
        Serie series = await SeedSeriesAsync();
        SignInAs(UzivatelRole.Lekar);

        Func<Task> handle = () => HandleAsync(series, stage, _doctor, s_plannedAt);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Stažení a plánování může měnit pouze fyzik.");
        (await StoredSeriesAsync()).Should().BeEquivalentTo(new { StazeniUzivatelID = (int?)null, PlanovaniUzivatelID = (int?)null });
    }

    [Test]
    public async Task Handle_DrawingRecordedByAPhysicist_IsForbiddenAndChangesNothing()
    {
        Serie series = await SeedSeriesAsync();
        SignInAs(UzivatelRole.Fyzik);

        Func<Task> handle = () => HandleAsync(series, SerieWorkflowStage.Zakresleni, _physicist);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Zakreslení může měnit pouze lékař.");
        (await StoredSeriesAsync()).Should().BeEquivalentTo(new { KonturaceUzivatelID = (int?)null, ZakresleniDatum = (DateOnly?)null });
    }

    [Test]
    public async Task Handle_UnknownSeries_ThrowsNotFound()
    {
        SignInAs(UzivatelRole.Fyzik);
        var command = new RecordSerieWorkflowStageCommand(UnknownId, SerieWorkflowStage.Stazeni, _physicist.UzivatelID, PlannedAt: null);

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Serie 9999 not found");
    }

    [Test]
    public async Task Handle_UnknownSeriesAndWrongRole_IsReportedAsForbidden()
    {
        SignInAs(UzivatelRole.Lekar);
        var command = new RecordSerieWorkflowStageCommand(UnknownId, SerieWorkflowStage.Stazeni, _doctor.UzivatelID, PlannedAt: null);

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>();
    }

    [TestCase(true, false, Description = "archived")]
    [TestCase(false, true, Description = "deleted")]
    public async Task Handle_ArchivedOrDeletedSeries_IsForbiddenAndChangesNothing(bool isArchived, bool isDeleted)
    {
        Serie series = await SeedSeriesAsync(TestData.Series(_patient, isArchived: isArchived, isDeleted: isDeleted));

        Func<Task> handle = () => HandleAsync(series, SerieWorkflowStage.Zahajeni, _doctor);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Workflow archivované nebo odstraněné série nelze měnit.");
        (await StoredSeriesAsync()).ZahajeniDatum.Should().BeNull();
    }

    [Test]
    public void Constructor_NullDependency_Throws()
    {
        using AppDbContext db = _database.CreateContext();

        Action withoutDb = () => _ = new RecordSerieWorkflowStageHandler(null!, _currentUser.Object, _clock.Object);
        Action withoutCurrentUser = () => _ = new RecordSerieWorkflowStageHandler(db, null!, _clock.Object);
        Action withoutClock = () => _ = new RecordSerieWorkflowStageHandler(db, _currentUser.Object, null!);

        withoutDb.Should().Throw<ArgumentNullException>();
        withoutCurrentUser.Should().Throw<ArgumentNullException>();
        withoutClock.Should().Throw<ArgumentNullException>();
    }

    private Task HandleAsync(Serie series, SerieWorkflowStage stage, Uzivatel worker, DateTime? plannedAt = null) =>
        HandleAsync(new RecordSerieWorkflowStageCommand(series.SerieID, stage, worker.UzivatelID, plannedAt));

    private async Task HandleAsync(RecordSerieWorkflowStageCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        await new RecordSerieWorkflowStageHandler(db, _currentUser.Object, _clock.Object).Handle(command, CancellationToken.None);
    }

    private void SignInAs(UzivatelRole role) => _currentUser.Setup(user => user.IsInRole(role)).Returns(true);

    private async Task<Serie> SeedSeriesAsync(Serie? series = null)
    {
        series ??= TestData.Series(_patient);
        await _database.SeedAsync(series);
        return series;
    }

    private async Task<Serie> StoredSeriesAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        return await db.Serie.SingleAsync();
    }
}
