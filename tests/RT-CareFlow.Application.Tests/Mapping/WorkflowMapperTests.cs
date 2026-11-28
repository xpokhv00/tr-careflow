using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.Tests.Mapping;

[TestFixture]
public class WorkflowMapperTests
{
    private const int PhysicistId = 30;
    private const int DoctorId = 7;

    private static readonly DateOnly s_ctSimDate = new(2026, 11, 23);
    private static readonly DateTime s_downloadedAt = new(2026, 11, 24, 8, 15, 0, DateTimeKind.Utc);
    private static readonly DateTime s_contouredAt = new(2026, 11, 25, 13, 40, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_contoursDrawnOn = new(2026, 11, 26);
    private static readonly DateTime s_plannedAt = new(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc);
    private static readonly DateOnly s_treatmentStart = new(2026, 12, 7);

    [Test]
    public void Map_SeriesWithNothingRecorded_HasNoStepDoneAndNoWarning()
    {
        Serie series = NewSeries();

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Should().BeEquivalentTo(new WorkflowDto(
            new WorkflowDateStepDto(false, null),
            new WorkflowUserStepDto(false, null, null),
            new WorkflowUserStepDto(false, null, null),
            new WorkflowDateStepDto(false, null),
            new WorkflowUserStepDto(false, null, null),
            CompletedSteps: 0,
            TotalSteps: 5,
            ZakresleniChybi: false,
            PlanovatChybi: false));
    }

    [Test]
    public void Map_CtSimulationDateRecorded_CompletesStepOne()
    {
        Serie series = NewSeries();
        series.CtSimDatum = s_ctSimDate;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step1CtSim.Should().Be(new WorkflowDateStepDto(true, s_ctSimDate));
    }

    [Test]
    public void Map_DownloadWithWorkerAndTime_CompletesStepTwoAndNamesTheWorker()
    {
        Serie series = NewSeries();
        series.StazeniUzivatelID = PhysicistId;
        series.StazeniUzivatel = Physicist();
        series.StazenoDatumCas = s_downloadedAt;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step2Stazeni.Should().Be(new WorkflowUserStepDto(
            true, new UzivatelRefDto(PhysicistId, "Fiala Petr", UzivatelRole.Fyzik), s_downloadedAt));
    }

    [Test]
    public void Map_DownloadWithWorkerButNoTime_IsNotDone()
    {
        Serie series = NewSeries();
        series.StazeniUzivatelID = PhysicistId;
        series.StazeniUzivatel = Physicist();

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step2Stazeni.Done.Should().BeFalse();
        workflow.Step2Stazeni.Uzivatel.Should().Be(new UzivatelRefDto(PhysicistId, "Fiala Petr", UzivatelRole.Fyzik));
    }

    [Test]
    public void Map_DownloadWithTimeButNoWorker_IsNotDone()
    {
        Serie series = NewSeries();
        series.StazenoDatumCas = s_downloadedAt;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step2Stazeni.Should().Be(new WorkflowUserStepDto(false, null, s_downloadedAt));
    }

    [Test]
    public void Map_ContouringWithWorkerAndTime_CompletesStepThreeAndNamesTheWorker()
    {
        Serie series = NewSeries();
        series.KonturaceUzivatelID = DoctorId;
        series.KonturaceUzivatel = Doctor();
        series.KonturaceDatumCas = s_contouredAt;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step3Konturace.Should().Be(new WorkflowUserStepDto(
            true, new UzivatelRefDto(DoctorId, "Dvořáková Eva", UzivatelRole.Lekar), s_contouredAt));
    }

    [TestCase(true, false)]
    [TestCase(false, true)]
    public void Map_ContouringWithOnlyWorkerOrOnlyTime_IsNotDone(bool hasWorker, bool hasTime)
    {
        Serie series = NewSeries();
        series.KonturaceUzivatelID = hasWorker ? DoctorId : null;
        series.KonturaceDatumCas = hasTime ? s_contouredAt : null;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step3Konturace.Done.Should().BeFalse();
    }

    [Test]
    public void Map_ContoursDrawnDateRecorded_CompletesStepFour()
    {
        Serie series = NewSeries();
        series.ZakresleniDatum = s_contoursDrawnOn;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step4Zakresleni.Should().Be(new WorkflowDateStepDto(true, s_contoursDrawnOn));
    }

    [Test]
    public void Map_PlanningWithWorkerAndTime_CompletesStepFiveAndNamesTheWorker()
    {
        Serie series = NewSeries();
        series.PlanovaniUzivatelID = PhysicistId;
        series.PlanovaniUzivatel = Physicist();
        series.PlanovaniDatumCas = s_plannedAt;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step5Planovani.Should().Be(new WorkflowUserStepDto(
            true, new UzivatelRefDto(PhysicistId, "Fiala Petr", UzivatelRole.Fyzik), s_plannedAt));
    }

    [TestCase(true, false)]
    [TestCase(false, true)]
    public void Map_PlanningWithOnlyWorkerOrOnlyTime_IsNotDone(bool hasWorker, bool hasTime)
    {
        Serie series = NewSeries();
        series.PlanovaniUzivatelID = hasWorker ? PhysicistId : null;
        series.PlanovaniDatumCas = hasTime ? s_plannedAt : null;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step5Planovani.Done.Should().BeFalse();
    }

    [Test]
    public void Map_WorkerAssignedButNotLoaded_KeepsTheStepDoneWithoutTheWorkerName()
    {
        Serie series = NewSeries();
        series.PlanovaniUzivatelID = PhysicistId;
        series.PlanovaniDatumCas = s_plannedAt;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.Step5Planovani.Should().Be(new WorkflowUserStepDto(true, null, s_plannedAt));
    }

    [Test]
    public void Map_EveryStepRecorded_CountsFiveOfFiveSteps()
    {
        Serie series = FinishedSeries();

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.CompletedSteps.Should().Be(5);
        workflow.TotalSteps.Should().Be(5);
    }

    [Test]
    public void Map_SomeStepsRecorded_CountsOnlyTheDoneOnes()
    {
        Serie series = NewSeries();
        series.CtSimDatum = s_ctSimDate;
        series.StazeniUzivatelID = PhysicistId;
        series.StazenoDatumCas = s_downloadedAt;
        series.KonturaceUzivatelID = DoctorId;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.CompletedSteps.Should().Be(2);
    }

    [Test]
    public void Map_TreatmentStartKnownButContoursNotDrawn_WarnsThatContoursAreMissing()
    {
        Serie series = NewSeries();
        series.ZahajeniDatum = s_treatmentStart;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.ZakresleniChybi.Should().BeTrue();
    }

    [Test]
    public void Map_TreatmentStartKnownAndContoursDrawn_DoesNotWarnAboutContours()
    {
        Serie series = NewSeries();
        series.ZahajeniDatum = s_treatmentStart;
        series.ZakresleniDatum = s_contoursDrawnOn;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.ZakresleniChybi.Should().BeFalse();
    }

    [Test]
    public void Map_TreatmentStartUnknown_DoesNotWarnAboutContours()
    {
        Serie series = NewSeries();

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.ZakresleniChybi.Should().BeFalse();
    }

    [Test]
    public void Map_ContoursDrawnButNoPlannerAssigned_WarnsThatThePlannerIsMissing()
    {
        Serie series = NewSeries();
        series.ZakresleniDatum = s_contoursDrawnOn;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.PlanovatChybi.Should().BeTrue();
    }

    [Test]
    public void Map_ContoursDrawnAndPlannerAssigned_DoesNotWarnAboutThePlanner()
    {
        Serie series = NewSeries();
        series.ZakresleniDatum = s_contoursDrawnOn;
        series.PlanovaniUzivatelID = PhysicistId;

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.PlanovatChybi.Should().BeFalse();
    }

    [Test]
    public void Map_ContoursNotDrawn_DoesNotWarnAboutThePlanner()
    {
        Serie series = NewSeries();

        WorkflowDto workflow = WorkflowMapper.Map(series);

        workflow.PlanovatChybi.Should().BeFalse();
    }

    private static Serie NewSeries() => new() { SerieID = 38382, PacientID = 38382, Name = "C1" };

    private static Serie FinishedSeries()
    {
        Serie series = NewSeries();
        series.CtSimDatum = s_ctSimDate;
        series.StazeniUzivatelID = PhysicistId;
        series.StazenoDatumCas = s_downloadedAt;
        series.KonturaceUzivatelID = DoctorId;
        series.KonturaceDatumCas = s_contouredAt;
        series.ZakresleniDatum = s_contoursDrawnOn;
        series.PlanovaniUzivatelID = PhysicistId;
        series.PlanovaniDatumCas = s_plannedAt;
        series.ZahajeniDatum = s_treatmentStart;
        return series;
    }

    private static Uzivatel Physicist() =>
        new() { UzivatelID = PhysicistId, LastName = "Fiala", FirstName = "Petr", Role = UzivatelRole.Fyzik };

    private static Uzivatel Doctor() =>
        new() { UzivatelID = DoctorId, LastName = "Dvořáková", FirstName = "Eva", Role = UzivatelRole.Lekar };
}
