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
public class UpdateSerieHandlerTests
{
    private const int UnknownId = 9999;

    private static readonly DateOnly s_ctSimDate = new(2026, 11, 23);
    private static readonly DateTime s_downloadedAt = new(2026, 11, 24, 8, 15, 0, DateTimeKind.Utc);
    private static readonly DateTime s_contouredAt = new(2026, 11, 25, 13, 40, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_contoursDrawnOn = new(2026, 11, 26);
    private static readonly DateTime s_plannedAt = new(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_treatmentStart = new(2026, 12, 7);
    private static readonly DateTime s_treatmentStartRecordedAt = new(2026, 12, 7, 7, 30, 0, DateTimeKind.Unspecified);

    private TestDatabase _database = null!;
    private Mock<IWorkflowNotificationService> _notifications = null!;
    private Mock<ICurrentUserService> _currentUser = null!;
    private Uzivatel _physicist = null!;
    private Uzivatel _otherPhysicist = null!;
    private Uzivatel _doctor = null!;
    private Serie _series = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _notifications = new Mock<IWorkflowNotificationService>();
        _currentUser = new Mock<ICurrentUserService>();
        _physicist = TestData.Physicist();
        _otherPhysicist = TestData.Physicist("Horák", "Tomáš", "tomas.horak@nemocnice.example");
        _doctor = TestData.Doctor();
        _series = TestData.Series(TestData.Patient(), "C1", s_ctSimDate, downloadedBy: _physicist, downloadedAt: s_downloadedAt);
        await _database.SeedAsync(_series, _otherPhysicist, _doctor);
    }

    [Test]
    public async Task Handle_ExistingSeries_ReplacesEveryValue()
    {
        SignInAs(UzivatelRole.Fyzik, UzivatelRole.Lekar);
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
        SignInAs(UzivatelRole.Fyzik);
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
        SignInAs(UzivatelRole.Lekar);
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
        SignInAs(UzivatelRole.Fyzik);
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
        SignInAs(UzivatelRole.Lekar);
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
        SignInAs(UzivatelRole.Fyzik);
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
        SignInAs(UzivatelRole.Fyzik);
        UpdateSerieCommand command = CurrentValues() with { Name = "C1b", StazenoDatumCas = s_downloadedAt.AddHours(2), Note = "přeplánováno" };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(It.IsAny<WorkflowStepAssignedEvent>(), It.IsAny<CancellationToken>()),
            Times.Never());
    }

    [Test]
    public async Task Handle_WorkerRemovedFromStep_QueuesNoNotification()
    {
        SignInAs(UzivatelRole.Fyzik);
        UpdateSerieCommand command = CurrentValues() with { StazeniUzivatelId = null, StazenoDatumCas = null };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(It.IsAny<WorkflowStepAssignedEvent>(), It.IsAny<CancellationToken>()),
            Times.Never());
    }

    [Test]
    public async Task Handle_WorkersOfSeveralStepsChanged_QueuesOneNotificationPerChangedStep()
    {
        SignInAs(UzivatelRole.Fyzik, UzivatelRole.Lekar);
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
        SignInAs(UzivatelRole.Fyzik);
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
        SignInAs(UzivatelRole.Fyzik);
        UpdateSerieCommand command = CurrentValues() with { PlanovaniUzivatelId = _otherPhysicist.UzivatelID, PlanovaniDatumCas = s_plannedAt };

        await HandleAsync(command);

        _notifications.Verify(
            service => service.EnqueueAsync(
                It.Is<WorkflowStepAssignedEvent>(assigned => assigned.UzivatelFullName == _otherPhysicist.FullName),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task Handle_WorkflowStepsUnchanged_NeedsNoRole()
    {
        UpdateSerieCommand command = CurrentValues() with { Name = "C1b", CtSimDatum = new DateOnly(2026, 11, 20), Note = "změna frakcionace" };

        await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            Name = "C1b",
            CtSimDatum = new DateOnly(2026, 11, 20),
            Note = "změna frakcionace",
            StazeniUzivatelID = (int?)_physicist.UzivatelID,
            StazenoDatumCas = s_downloadedAt,
        });
    }

    [Test]
    public async Task Handle_DownloadingPhysicistChangedByADoctor_IsForbiddenAndChangesNothing()
    {
        SignInAs(UzivatelRole.Lekar);
        UpdateSerieCommand command = CurrentValues() with { Name = "C1b", StazeniUzivatelId = _otherPhysicist.UzivatelID };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Stažení a plánování může měnit pouze fyzik.");
        await AssertSeriesUnchangedAsync();
    }

    [Test]
    public async Task Handle_OnlyTheTimeOfTheDownloadChangedByADoctor_IsForbidden()
    {
        SignInAs(UzivatelRole.Lekar);
        UpdateSerieCommand command = CurrentValues() with { StazenoDatumCas = s_downloadedAt.AddHours(2) };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>();
        await AssertSeriesUnchangedAsync();
    }

    [TestCase(true, false, Description = "who plans")]
    [TestCase(false, true, Description = "when it is planned")]
    public async Task Handle_PlanningChangedByADoctor_IsForbiddenAndChangesNothing(bool withWorker, bool withTime)
    {
        SignInAs(UzivatelRole.Lekar);
        UpdateSerieCommand command = CurrentValues() with
        {
            PlanovaniUzivatelId = withWorker ? _otherPhysicist.UzivatelID : null,
            PlanovaniDatumCas = withTime ? s_plannedAt : null,
        };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Stažení a plánování může měnit pouze fyzik.");
        await AssertSeriesUnchangedAsync();
    }

    [TestCase(true, false, false, Description = "who contours")]
    [TestCase(false, true, false, Description = "when it was contoured")]
    [TestCase(false, false, true, Description = "when the contours were drawn")]
    public async Task Handle_DrawingStageChangedByAPhysicist_IsForbiddenAndChangesNothing(bool withWorker, bool withTime, bool withDrawingDate)
    {
        SignInAs(UzivatelRole.Fyzik);
        UpdateSerieCommand command = CurrentValues() with
        {
            KonturaceUzivatelId = withWorker ? _doctor.UzivatelID : null,
            KonturaceDatumCas = withTime ? s_contouredAt : null,
            ZakresleniDatum = withDrawingDate ? s_contoursDrawnOn : null,
        };

        Func<Task> handle = () => HandleAsync(command);

        await handle.Should().ThrowAsync<ForbiddenException>().WithMessage("Zakreslení může měnit pouze lékař.");
        await AssertSeriesUnchangedAsync();
    }

    [Test]
    public async Task Handle_PhysicistStagesPreserved_KeepsThemWhateverTheCommandCarriesAndNeedsNoRole()
    {
        UpdateSerieCommand command = CurrentValues() with
        {
            Name = "C1b",
            StazeniUzivatelId = null,
            StazenoDatumCas = null,
            PlanovaniUzivatelId = _otherPhysicist.UzivatelID,
            PlanovaniDatumCas = s_plannedAt,
            PreserveFyzikStages = true,
        };

        await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            Name = "C1b",
            StazeniUzivatelID = (int?)_physicist.UzivatelID,
            StazenoDatumCas = s_downloadedAt,
            PlanovaniUzivatelID = (int?)null,
            PlanovaniDatumCas = (DateTime?)null,
        });
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_DrawingStagePreserved_KeepsItWhateverTheCommandCarriesAndNeedsNoRole()
    {
        await SeedDrawingStageAsync();
        UpdateSerieCommand command = CurrentValues() with
        {
            Name = "C1b",
            KonturaceUzivatelId = null,
            KonturaceDatumCas = null,
            ZakresleniDatum = null,
            PreserveZakresleni = true,
        };

        await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            Name = "C1b",
            KonturaceUzivatelID = (int?)_doctor.UzivatelID,
            KonturaceDatumCas = s_contouredAt,
            ZakresleniDatum = s_contoursDrawnOn,
        });
        _notifications.VerifyNoOtherCalls();
    }

    [Test]
    public async Task Handle_PreservedStagesOfTheOtherRole_LetADoctorChangeTheDrawingStage()
    {
        SignInAs(UzivatelRole.Lekar);
        UpdateSerieCommand command = CurrentValues() with
        {
            StazeniUzivatelId = null,
            StazenoDatumCas = null,
            KonturaceUzivatelId = _doctor.UzivatelID,
            KonturaceDatumCas = s_contouredAt,
            ZakresleniDatum = s_contoursDrawnOn,
            PreserveFyzikStages = true,
        };

        await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            StazeniUzivatelID = (int?)_physicist.UzivatelID,
            StazenoDatumCas = s_downloadedAt,
            KonturaceUzivatelID = (int?)_doctor.UzivatelID,
            KonturaceDatumCas = s_contouredAt,
            ZakresleniDatum = s_contoursDrawnOn,
        });
    }

    [Test]
    public async Task Handle_TreatmentStartDateChanged_ForgetsWhoRecordedTheStart()
    {
        await SeedRecordedTreatmentStartAsync();
        UpdateSerieCommand command = CurrentValues() with { ZahajeniDatum = s_treatmentStart.AddDays(7) };

        SerieDetailDto result = await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            ZahajeniDatum = s_treatmentStart.AddDays(7),
            ZahajeniUzivatelID = (int?)null,
            ZahajeniDatumCas = (DateTime?)null,
        });
        result.Workflow.StepZahajeni.Should().Be(new WorkflowDateStepDto(true, s_treatmentStart.AddDays(7)));
    }

    [Test]
    public async Task Handle_TreatmentStartDateUnchanged_KeepsWhoRecordedTheStartAndReturnsIt()
    {
        await SeedRecordedTreatmentStartAsync();
        UpdateSerieCommand command = CurrentValues() with { Name = "C1b" };

        SerieDetailDto result = await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            ZahajeniDatum = s_treatmentStart,
            ZahajeniUzivatelID = (int?)_doctor.UzivatelID,
            ZahajeniDatumCas = s_treatmentStartRecordedAt,
        });
        result.Workflow.StepZahajeni.Should().Be(new WorkflowDateStepDto(true, s_treatmentStart)
        {
            Uzivatel = new UzivatelRefDto(_doctor.UzivatelID, "Dvořáková Eva", UzivatelRole.Lekar),
            DatumCas = s_treatmentStartRecordedAt,
        });
    }

    [Test]
    public async Task Handle_TreatmentStartPreserved_KeepsItWhateverTheCommandCarries()
    {
        await SeedRecordedTreatmentStartAsync();
        UpdateSerieCommand command = CurrentValues() with { ZahajeniDatum = null, PreserveZahajeni = true };

        await HandleAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            ZahajeniDatum = s_treatmentStart,
            ZahajeniUzivatelID = (int?)_doctor.UzivatelID,
            ZahajeniDatumCas = s_treatmentStartRecordedAt,
        });
    }

    [Test]
    public void Constructor_NoCurrentUser_Throws()
    {
        using AppDbContext db = _database.CreateContext();

        Action create = () => _ = new UpdateSerieHandler(db, _notifications.Object, null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private async Task<SerieDetailDto> HandleAsync(UpdateSerieCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new UpdateSerieHandler(db, _notifications.Object, _currentUser.Object).Handle(command, CancellationToken.None);
    }

    /// <summary>Gives the signed-in user the roles; a user of the application has one, a test may need both.</summary>
    private void SignInAs(params UzivatelRole[] roles)
    {
        foreach (UzivatelRole role in roles)
        {
            _currentUser.Setup(user => user.IsInRole(role)).Returns(true);
        }
    }

    private async Task SeedDrawingStageAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        Serie stored = await db.Serie.SingleAsync();
        stored.KonturaceUzivatelID = _doctor.UzivatelID;
        stored.KonturaceDatumCas = s_contouredAt;
        stored.ZakresleniDatum = s_contoursDrawnOn;
        await db.SaveChangesAsync();

        _series.KonturaceUzivatelID = stored.KonturaceUzivatelID;
        _series.KonturaceDatumCas = stored.KonturaceDatumCas;
        _series.ZakresleniDatum = stored.ZakresleniDatum;
    }

    private async Task SeedRecordedTreatmentStartAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        Serie stored = await db.Serie.SingleAsync();
        stored.ZahajeniDatum = s_treatmentStart;
        stored.ZahajeniUzivatelID = _doctor.UzivatelID;
        stored.ZahajeniDatumCas = s_treatmentStartRecordedAt;
        await db.SaveChangesAsync();

        _series.ZahajeniDatum = stored.ZahajeniDatum;
    }

    private async Task AssertSeriesUnchangedAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            Name = "C1",
            StazeniUzivatelID = (int?)_physicist.UzivatelID,
            StazenoDatumCas = s_downloadedAt,
            KonturaceUzivatelID = (int?)null,
            KonturaceDatumCas = (DateTime?)null,
            ZakresleniDatum = (DateOnly?)null,
            PlanovaniUzivatelID = (int?)null,
            PlanovaniDatumCas = (DateTime?)null,
        });
        _notifications.VerifyNoOtherCalls();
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
