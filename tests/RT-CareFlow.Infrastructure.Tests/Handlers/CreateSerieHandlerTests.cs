using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common.Exceptions;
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
public class CreateSerieHandlerTests
{
    private static readonly DateOnly s_ctSimDate = new(2026, 11, 23);
    private static readonly DateTime s_downloadedAt = new(2026, 11, 24, 8, 15, 0, DateTimeKind.Utc);
    private static readonly DateTime s_contouredAt = new(2026, 11, 25, 13, 40, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_contoursDrawnOn = new(2026, 11, 26);
    private static readonly DateTime s_plannedAt = new(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_treatmentStart = new(2026, 12, 7);

    private TestDatabase _database = null!;
    private Mock<IWorkflowNotificationService> _notifications = null!;
    private Mock<ICurrentUserService> _currentUser = null!;
    private Pacient _patient = null!;
    private Uzivatel _physicist = null!;
    private Uzivatel _doctor = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _notifications = new Mock<IWorkflowNotificationService>();
        _currentUser = new Mock<ICurrentUserService>();
        _patient = TestData.Patient();
        _physicist = TestData.Physicist();
        _doctor = TestData.Doctor();
        await _database.SeedAsync(_patient, _physicist, _doctor);
    }

    [Test]
    public async Task Handle_NewSeries_IsSavedWithEveryValue()
    {
        SignInAs(UzivatelRole.Fyzik, UzivatelRole.Lekar);

        await HandleAsync(CommandWithEveryStep());

        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie.SingleAsync();
        series.Should().BeEquivalentTo(new
        {
            _patient.PacientID,
            Name = "C1",
            CtSimDatum = s_ctSimDate,
            StazeniUzivatelID = (int?)_physicist.UzivatelID,
            StazenoDatumCas = s_downloadedAt,
            KonturaceUzivatelID = (int?)_doctor.UzivatelID,
            KonturaceDatumCas = s_contouredAt,
            ZahajeniDatum = s_treatmentStart,
            ZakresleniDatum = s_contoursDrawnOn,
            PlanovaniUzivatelID = (int?)_physicist.UzivatelID,
            PlanovaniDatumCas = s_plannedAt,
            Note = "bolus 5 mm",
            Archivovano = false,
            Odstraneno = false,
            VytvorenoKym = TestUsers.Operator,
        });
    }

    [Test]
    public async Task Handle_NewSeries_ReturnsItsDetailWithThePatientTheDeadlineAndTheWorkflow()
    {
        SignInAs(UzivatelRole.Fyzik, UzivatelRole.Lekar);

        SerieDetailDto result = await HandleAsync(CommandWithEveryStep());

        result.Should().BeEquivalentTo(new
        {
            _patient.PacientID,
            RodneCislo = TestData.BirthNumber,
            PacientFullName = "Novák Jan",
            Name = "C1",
            ZahajeniDatum = s_treatmentStart,
            OVS = new DateOnly(2026, 12, 4),
            Note = "bolus 5 mm",
        });
        result.Kurzy.Should().BeEmpty();
        result.Workflow.CompletedSteps.Should().Be(4);
        result.Workflow.Step3Konturace.Uzivatel.Should().Be(new UzivatelRefDto(_doctor.UzivatelID, "Dvořáková Eva", UzivatelRole.Lekar));
    }

    [Test]
    public async Task Handle_NewSeries_ReturnsTheIdentifierOfTheSavedRow()
    {
        SerieDetailDto result = await HandleAsync(Command());

        await using AppDbContext db = _database.CreateContext();
        result.SerieID.Should().Be((await db.Serie.SingleAsync()).SerieID);
    }

    [Test]
    public async Task Handle_NoWorkerAssigned_QueuesNoNotification()
    {
        await HandleAsync(Command());

        _notifications.Verify(
            service => service.EnqueueAsync(It.IsAny<WorkflowStepAssignedEvent>(), It.IsAny<CancellationToken>()),
            Times.Never());
    }

    [Test]
    public async Task Handle_DownloadingPhysicistAssigned_QueuesNotificationForTheDownloadStep()
    {
        SignInAs(UzivatelRole.Fyzik);
        CreateSerieCommand command = Command() with { StazeniUzivatelId = _physicist.UzivatelID, StazenoDatumCas = s_downloadedAt };

        SerieDetailDto result = await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned =>
                    assigned.Action == "stazeni"
                    && assigned.SerieID == result.SerieID
                    && assigned.CourseId == "C1"
                    && assigned.UzivatelID == _physicist.UzivatelID
                    && assigned.UzivatelRole == "Fyzik"
                    && assigned.DatumCas == s_downloadedAt),
                It.IsAny<CancellationToken>()),
            Times.Once());
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_ContouringDoctorAssigned_QueuesNotificationForTheContouringStep()
    {
        SignInAs(UzivatelRole.Lekar);
        CreateSerieCommand command = Command() with { KonturaceUzivatelId = _doctor.UzivatelID, KonturaceDatumCas = s_contouredAt };

        SerieDetailDto result = await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned =>
                    assigned.Action == "konturace"
                    && assigned.SerieID == result.SerieID
                    && assigned.CourseId == "C1"
                    && assigned.UzivatelID == _doctor.UzivatelID
                    && assigned.UzivatelRole == "Lekar"
                    && assigned.DatumCas == s_contouredAt),
                It.IsAny<CancellationToken>()),
            Times.Once());
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_PlanningPhysicistAssigned_QueuesNotificationForThePlanningStep()
    {
        SignInAs(UzivatelRole.Fyzik);
        CreateSerieCommand command = Command() with { PlanovaniUzivatelId = _physicist.UzivatelID, PlanovaniDatumCas = s_plannedAt };

        SerieDetailDto result = await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned =>
                    assigned.Action == "planovani"
                    && assigned.SerieID == result.SerieID
                    && assigned.CourseId == "C1"
                    && assigned.UzivatelID == _physicist.UzivatelID
                    && assigned.UzivatelRole == "Fyzik"
                    && assigned.DatumCas == s_plannedAt),
                It.IsAny<CancellationToken>()),
            Times.Once());
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_WorkerAssignedToEveryStep_QueuesOneNotificationPerStep()
    {
        SignInAs(UzivatelRole.Fyzik, UzivatelRole.Lekar);

        await HandleAsync(CommandWithEveryStep());

        foreach (string step in new[] { "stazeni", "konturace", "planovani" })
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
        SignInAs(UzivatelRole.Fyzik);
        DateTime before = DateTime.UtcNow;

        await HandleAsync(Command() with { PlanovaniUzivatelId = _physicist.UzivatelID });

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned => assigned.DatumCas >= before && assigned.DatumCas <= DateTime.UtcNow),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task Handle_WorkerAssigned_NotificationCarriesThePatientAndTheNameOfTheWorker()
    {
        SignInAs(UzivatelRole.Lekar);
        CreateSerieCommand command = Command() with { KonturaceUzivatelId = _doctor.UzivatelID, KonturaceDatumCas = s_contouredAt };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned =>
                    assigned.RodneCislo == _patient.RodneCislo
                    && assigned.UzivatelFullName == _doctor.FullName
                    && assigned.UzivatelRole == "Lekar"),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task Handle_UnknownPatient_ThrowsNotFoundAndSavesNothing()
    {
        CreateSerieCommand command = Command() with { PacientId = _patient.PacientID + 1000 };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<KeyNotFoundException>();
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_SeriesWithoutWorkflowSteps_NeedsNoRole()
    {
        CreateSerieCommand command = Command() with { CtSimDatum = s_ctSimDate, ZahajeniDatum = s_treatmentStart, Note = "bolus 5 mm" };

        SerieDetailDto result = await HandleAsync(command);

        result.Should().BeEquivalentTo(new { Name = "C1", CtSimDatum = s_ctSimDate, ZahajeniDatum = s_treatmentStart });
    }

    [TestCase(true, false, Description = "who downloaded")]
    [TestCase(false, true, Description = "when it was downloaded")]
    public async Task Handle_DownloadStepFilledInByADoctor_IsForbiddenAndSavesNothing(bool withWorker, bool withTime)
    {
        SignInAs(UzivatelRole.Lekar);
        CreateSerieCommand command = Command() with
        {
            StazeniUzivatelId = withWorker ? _physicist.UzivatelID : null,
            StazenoDatumCas = withTime ? s_downloadedAt : null,
        };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Stažení a plánování může měnit pouze fyzik.");
        await AssertNothingSavedAsync();
    }

    [TestCase(true, false, Description = "who plans")]
    [TestCase(false, true, Description = "when it is planned")]
    public async Task Handle_PlanningStepFilledInByADoctor_IsForbiddenAndSavesNothing(bool withWorker, bool withTime)
    {
        SignInAs(UzivatelRole.Lekar);
        CreateSerieCommand command = Command() with
        {
            PlanovaniUzivatelId = withWorker ? _physicist.UzivatelID : null,
            PlanovaniDatumCas = withTime ? s_plannedAt : null,
        };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Stažení a plánování může měnit pouze fyzik.");
        await AssertNothingSavedAsync();
    }

    [TestCase(true, false, false, Description = "who contours")]
    [TestCase(false, true, false, Description = "when it was contoured")]
    [TestCase(false, false, true, Description = "when the contours were drawn")]
    public async Task Handle_DrawingStageFilledInByAPhysicist_IsForbiddenAndSavesNothing(bool withWorker, bool withTime, bool withDrawingDate)
    {
        SignInAs(UzivatelRole.Fyzik);
        CreateSerieCommand command = Command() with
        {
            KonturaceUzivatelId = withWorker ? _doctor.UzivatelID : null,
            KonturaceDatumCas = withTime ? s_contouredAt : null,
            ZakresleniDatum = withDrawingDate ? s_contoursDrawnOn : null,
        };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Zakreslení může měnit pouze lékař.");
        await AssertNothingSavedAsync();
    }

    [Test]
    public async Task Handle_WorkflowStepFilledInByAUserWithoutRole_IsForbidden()
    {
        CreateSerieCommand command = Command() with { PlanovaniUzivatelId = _physicist.UzivatelID };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>();
    }

    [Test]
    public async Task Handle_ForbiddenStepForAnUnknownPatient_IsReportedAsForbidden()
    {
        SignInAs(UzivatelRole.Lekar);
        CreateSerieCommand command = Command() with { PacientId = _patient.PacientID + 1000, PlanovaniUzivatelId = _physicist.UzivatelID };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>();
    }

    [Test]
    public void Constructor_NoNotificationService_Throws()
    {
        using AppDbContext db = _database.CreateContext();

        Action create = () => _ = new CreateSerieHandler(db, null!, _currentUser.Object);

        create.Should().Throw<ArgumentNullException>();
    }

    [Test]
    public void Constructor_NoCurrentUser_Throws()
    {
        using AppDbContext db = _database.CreateContext();

        Action create = () => _ = new CreateSerieHandler(db, _notifications.Object, null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private async Task<SerieDetailDto> HandleAsync(CreateSerieCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new CreateSerieHandler(db, _notifications.Object, _currentUser.Object).Handle(command, CancellationToken.None);
    }

    /// <summary>Gives the signed-in user the roles; a user of the application has one, a test may need both.</summary>
    private void SignInAs(params UzivatelRole[] roles)
    {
        foreach (UzivatelRole role in roles)
        {
            _currentUser.Setup(user => user.IsInRole(role)).Returns(true);
        }
    }

    private async Task AssertNothingSavedAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        _notifications.VerifyNoOtherCalls();
    }

    private CreateSerieCommand Command() => new(
        _patient.PacientID,
        Name: "C1",
        CtSimDatum: null,
        StazeniUzivatelId: null,
        StazenoDatumCas: null,
        KonturaceUzivatelId: null,
        KonturaceDatumCas: null,
        ZahajeniDatum: null,
        ZakresleniDatum: null,
        PlanovaniUzivatelId: null,
        PlanovaniDatumCas: null,
        Note: null);

    private CreateSerieCommand CommandWithEveryStep() => new(
        _patient.PacientID,
        Name: "C1",
        s_ctSimDate,
        _physicist.UzivatelID,
        s_downloadedAt,
        _doctor.UzivatelID,
        s_contouredAt,
        s_treatmentStart,
        s_contoursDrawnOn,
        _physicist.UzivatelID,
        s_plannedAt,
        Note: "bolus 5 mm");
}
