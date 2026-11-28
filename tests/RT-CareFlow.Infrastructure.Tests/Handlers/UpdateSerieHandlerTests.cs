using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class UpdateSerieHandlerTests
{
    private const int UnknownId = 9999;

    private static readonly DateOnly s_ctSimDate = new(2026, 11, 23);
    private static readonly DateTime s_downloadedAt = new(2026, 11, 24, 8, 15, 0, DateTimeKind.Utc);
    private static readonly DateTime s_contouredAt = new(2026, 11, 25, 13, 40, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_contoursDrawnOn = new(2026, 11, 26);
    private static readonly DateTime s_plannedAt = new(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_treatmentStart = new(2026, 12, 7);

    private TestDatabase _database = null!;
    private Mock<IWorkflowNotificationService> _notifications = null!;
    private Uzivatel _physicist = null!;
    private Uzivatel _otherPhysicist = null!;
    private Uzivatel _doctor = null!;
    private Serie _series = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _notifications = new Mock<IWorkflowNotificationService>();
        _physicist = TestData.Physicist();
        _otherPhysicist = TestData.Physicist("Horák", "Tomáš", "tomas.horak@nemocnice.example");
        _doctor = TestData.Doctor();
        _series = TestData.Series(TestData.Patient(), "C1", s_ctSimDate, downloadedBy: _physicist, downloadedAt: s_downloadedAt);
        await _database.SeedAsync(_series, _otherPhysicist, _doctor);
    }

    [Test]
    public async Task Handle_ExistingSeries_ReplacesEveryValue()
    {
        var command = new UpdateSerieCommand(
            _series.SerieID,
            Name: "C1b",
            CtSimDatum: new DateOnly(2026, 11, 20),
            _otherPhysicist.UzivatelID,
            s_downloadedAt.AddHours(1),
            _doctor.UzivatelID,
            s_contouredAt,
            s_treatmentStart,
            s_contoursDrawnOn,
            _physicist.UzivatelID,
            s_plannedAt,
            Note: "změna frakcionace");

        await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        Serie stored = await db.Serie.SingleAsync();
        stored.Should().BeEquivalentTo(new
        {
            _series.PacientID,
            Name = "C1b",
            CtSimDatum = new DateOnly(2026, 11, 20),
            StazeniUzivatelID = (int?)_otherPhysicist.UzivatelID,
            StazenoDatumCas = s_downloadedAt.AddHours(1),
            KonturaceUzivatelID = (int?)_doctor.UzivatelID,
            KonturaceDatumCas = s_contouredAt,
            ZahajeniDatum = s_treatmentStart,
            ZakresleniDatum = s_contoursDrawnOn,
            PlanovaniUzivatelID = (int?)_physicist.UzivatelID,
            PlanovaniDatumCas = s_plannedAt,
            Note = "změna frakcionace",
        });
    }

    [Test]
    public async Task Handle_ValuesCleared_RemovesThemFromTheSeries()
    {
        UpdateSerieCommand command = CurrentValues() with { CtSimDatum = null, StazeniUzivatelId = null, StazenoDatumCas = null };

        await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            CtSimDatum = (DateOnly?)null,
            StazeniUzivatelID = (int?)null,
            StazenoDatumCas = (DateTime?)null,
        });
    }

    [Test]
    public async Task Handle_ExistingSeries_ReturnsTheDetailAfterTheChangeWithItsActiveCourses()
    {
        await _database.SeedAsync(TestData.Course(_series, "C1.1"), TestData.Course(_series, "C1.2", isActive: false));
        UpdateSerieCommand command = CurrentValues() with { Name = "C1b", KonturaceUzivatelId = _doctor.UzivatelID, KonturaceDatumCas = s_contouredAt };

        SerieDetailDto result = await HandleAsync(command);

        result.Should().BeEquivalentTo(new
        {
            _series.SerieID,
            RodneCislo = TestData.BirthNumber,
            PacientFullName = "Novák Jan",
            Name = "C1b",
        });
        result.Workflow.Step3Konturace.Should().Be(
            new WorkflowUserStepDto(true, new UzivatelRefDto(_doctor.UzivatelID, "Dvořáková Eva", UzivatelRole.Lekar), s_contouredAt));
        result.Kurzy.Should().ContainSingle().Which.Name.Should().Be("C1.1");
    }

    [Test]
    public async Task Handle_UnknownSeries_ThrowsNotFoundAndNotifiesNobody()
    {
        UpdateSerieCommand command = CurrentValues() with { SerieId = UnknownId, PlanovaniUzivatelId = _physicist.UzivatelID };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Serie 9999 not found");
        _notifications.Verify(
            service => service.EnqueueAsync(It.IsAny<WorkflowStepAssignedEvent>(), It.IsAny<CancellationToken>()),
            Times.Never());
    }

    [Test]
    public async Task Handle_PlannerAssignedForTheFirstTime_QueuesNotificationForThePlanningStep()
    {
        UpdateSerieCommand command = CurrentValues() with { PlanovaniUzivatelId = _otherPhysicist.UzivatelID, PlanovaniDatumCas = s_plannedAt };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned =>
                    assigned.Action == "planovani"
                    && assigned.SerieID == _series.SerieID
                    && assigned.RodneCislo == TestData.BirthNumber
                    && assigned.CourseId == "C1"
                    && assigned.UzivatelID == _otherPhysicist.UzivatelID
                    && assigned.UzivatelRole == "Fyzik"
                    && assigned.DatumCas == s_plannedAt),
                It.IsAny<CancellationToken>()),
            Times.Once());
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_ContouringDoctorAssignedForTheFirstTime_QueuesNotificationForTheContouringStep()
    {
        UpdateSerieCommand command = CurrentValues() with { KonturaceUzivatelId = _doctor.UzivatelID, KonturaceDatumCas = s_contouredAt };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned =>
                    assigned.Action == "konturace"
                    && assigned.SerieID == _series.SerieID
                    && assigned.RodneCislo == TestData.BirthNumber
                    && assigned.UzivatelID == _doctor.UzivatelID
                    && assigned.UzivatelRole == "Lekar"
                    && assigned.DatumCas == s_contouredAt),
                It.IsAny<CancellationToken>()),
            Times.Once());
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_DownloadingPhysicistReplacedByAnother_NotifiesTheNewOne()
    {
        UpdateSerieCommand command = CurrentValues() with { StazeniUzivatelId = _otherPhysicist.UzivatelID };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned =>
                    assigned.Action == "stazeni"
                    && assigned.SerieID == _series.SerieID
                    && assigned.UzivatelID == _otherPhysicist.UzivatelID
                    && assigned.DatumCas == s_downloadedAt),
                It.IsAny<CancellationToken>()),
            Times.Once());
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_WorkersUnchanged_QueuesNoNotification()
    {
        UpdateSerieCommand command = CurrentValues() with { Name = "C1b", StazenoDatumCas = s_downloadedAt.AddHours(2), Note = "přeplánováno" };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(It.IsAny<WorkflowStepAssignedEvent>(), It.IsAny<CancellationToken>()),
            Times.Never());
    }

    [Test]
    public async Task Handle_WorkerRemovedFromStep_QueuesNoNotification()
    {
        UpdateSerieCommand command = CurrentValues() with { StazeniUzivatelId = null, StazenoDatumCas = null };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(It.IsAny<WorkflowStepAssignedEvent>(), It.IsAny<CancellationToken>()),
            Times.Never());
    }

    [Test]
    public async Task Handle_WorkersOfSeveralStepsChanged_QueuesOneNotificationPerChangedStep()
    {
        UpdateSerieCommand command = CurrentValues() with
        {
            KonturaceUzivatelId = _doctor.UzivatelID,
            KonturaceDatumCas = s_contouredAt,
            PlanovaniUzivatelId = _physicist.UzivatelID,
            PlanovaniDatumCas = s_plannedAt,
        };

        await HandleAsync(command);

        foreach (string step in new[] { "konturace", "planovani" })
        {
            _notifications.Verify(
                service => service.EnqueueAsync(
                    It.Is<WorkflowStepAssignedEvent>(assigned => assigned.Action == step),
                    It.IsAny<CancellationToken>()),
                Times.Once());
        }

        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_WorkerAssignedWithoutTimeOfTheStep_StampsTheNotificationWithTheCurrentTime()
    {
        DateTime before = DateTime.UtcNow;

        await HandleAsync(CurrentValues() with { PlanovaniUzivatelId = _physicist.UzivatelID });

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned => assigned.DatumCas >= before && assigned.DatumCas <= DateTime.UtcNow),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task Handle_WorkerAssigned_NotificationCarriesTheNameOfTheWorker()
    {
        UpdateSerieCommand command = CurrentValues() with { PlanovaniUzivatelId = _otherPhysicist.UzivatelID, PlanovaniDatumCas = s_plannedAt };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned => assigned.UzivatelFullName == _otherPhysicist.FullName),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    private async Task<SerieDetailDto> HandleAsync(UpdateSerieCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new UpdateSerieHandler(db, _notifications.Object).Handle(command, CancellationToken.None);
    }

    /// <summary>A command that changes nothing; tests override what they are about.</summary>
    private UpdateSerieCommand CurrentValues() => new(
        _series.SerieID,
        _series.Name,
        _series.CtSimDatum,
        _series.StazeniUzivatelID,
        _series.StazenoDatumCas,
        _series.KonturaceUzivatelID,
        _series.KonturaceDatumCas,
        _series.ZahajeniDatum,
        _series.ZakresleniDatum,
        _series.PlanovaniUzivatelID,
        _series.PlanovaniDatumCas,
        _series.Note);
}
