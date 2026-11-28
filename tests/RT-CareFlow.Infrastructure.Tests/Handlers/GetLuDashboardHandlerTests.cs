using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class GetLuDashboardHandlerTests
{
    private const string Lu1 = "TrueBeam_LU1";
    private const string Lu2 = "TrueBeam_LU2";

    private const string DailyTreatment = "2_Daily Treatment";
    private const string NewStart = "1_New Start";
    private const string Stereotactic = "10_SBRT";
    private const string Pediatric = "8_ RT DETI";
    private const string PatientOnBreak = "Patient On Break";
    private const string Service = "Service";

    private const string Open = "Open";
    private const string InProgress = "In Progress";
    private const string Completed = "Completed";

    /// <summary>A winter day: Prague is one hour ahead of UTC.</summary>
    private static readonly DateOnly s_day = new(2026, 11, 10);

    private TestDatabase _database = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        await _database.SeedAsync(
            TestData.Accelerator("LU1", externalId: Lu1),
            TestData.Accelerator("LU2", externalId: Lu2),
            TestData.Accelerator("LU3", externalId: "TrueBeam_LU3"),
            TestData.Accelerator("LU4", externalId: "TrueBeam_LU4"),
            TestData.Accelerator("LU5", externalId: "TrueBeam_LU5"));
    }

    [Test]
    public async Task Handle_DayWithoutAppointments_ReturnsTheFiveDaysAndTheFiveMachinesEmpty()
    {
        LuDashboardDto dashboard = await HandleAsync(s_day);

        DateOnly[] fiveDays = [new(2026, 11, 8), new(2026, 11, 9), s_day, new(2026, 11, 11), new(2026, 11, 12)];
        dashboard.Date.Should().Be(s_day);
        dashboard.Dates.Should().Equal(fiveDays);
        dashboard.Kpis.Should().Be(new LuDashboardKpisDto(0, 0, 0, 0, 0));
        dashboard.Machines.Select(machine => machine.MachineId).Should().Equal("LU1", "LU2", "LU3", "LU4", "LU5");
        dashboard.Machines.Should().AllSatisfy(machine =>
        {
            machine.CompletedPatients.Should().Be(0);
            machine.RemainingPatients.Should().Be(0);
            machine.Days.Should().Equal(fiveDays.Select(day => new LuDashboardDayDto(day, 0, null, null)));
        });
    }

    [Test]
    public async Task Handle_DayWithAppointments_CountsDistinctPatientsPerGroup()
    {
        await SeedTypicalDayAsync();

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Kpis.Should().Be(new LuDashboardKpisDto(
            TreatmentPatients: 2,
            NewSetups: 1,
            PediatricPatients: 1,
            StereotacticPatients: 1,
            InterruptedPatients: 1));
    }

    [Test]
    public async Task Handle_DayWithAppointments_SplitsThePatientsOfEachMachineIntoCompletedAndRemaining()
    {
        await SeedTypicalDayAsync();

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Machines.Select(machine => (machine.MachineId, machine.CompletedPatients, machine.RemainingPatients)).Should().Equal(
            ("LU1", 1, 1),
            ("LU2", 1, 0),
            ("LU3", 0, 0),
            ("LU4", 0, 0),
            ("LU5", 0, 0));
    }

    [Test]
    public async Task Handle_DayWithAppointments_ShowsThePatientCountAndTheScheduledRangeOfTreatmentsInPragueTime()
    {
        await SeedTypicalDayAsync();

        LuDashboardDto dashboard = await HandleAsync(s_day);

        Machine(dashboard, "LU1").Days[2].Should().Be(new LuDashboardDayDto(s_day, 2, "07:00", "09:00"));
        Machine(dashboard, "LU2").Days[2].Should().Be(new LuDashboardDayDto(s_day, 1, "07:00", "07:00"));
        Machine(dashboard, "LU3").Days[2].Should().Be(new LuDashboardDayDto(s_day, 0, null, null));
    }

    [Test]
    public async Task Handle_RowsThatAreNotValidFeedAppointments_ChangeNothing()
    {
        await SeedTypicalDayAsync();
        LuDashboardDto expected = await HandleAsync(s_day);
        await _database.SeedAsync(
            TestData.Appointment("2026-11-10T10:00:00Z", 201, status: null),
            TestData.Appointment("2026-11-10T10:00:00Z", 202, status: "Cancelled"),
            TestData.Appointment("2026-11-10T10:00:00Z", 203, activity: "Overeni"),
            TestData.Appointment("2026-11-10T10:00:00Z", 204, activity: "2_Daily Treatment "),
            TestData.Appointment("2026-11-10T10:00:00Z", 0),
            TestData.Appointment("2026-11-10T10:00:00Z", 205, isFeedAppointment: false),
            TestData.Appointment("2026-11-10T10:00:00Z", 206, machineId: "LINAC-1"));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Should().BeEquivalentTo(expected);
    }

    [Test]
    public async Task Handle_ServiceOfTheMachine_CountsNoPatientAndDoesNotWidenTheScheduledRange()
    {
        await _database.SeedAsync(
            TestData.Appointment("2026-11-10T07:00:00Z", 101, status: Completed),
            TestData.Appointment("2026-11-10T18:00:00Z", 104, Service));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Kpis.Should().Be(new LuDashboardKpisDto(1, 0, 0, 0, 0));
        Machine(dashboard, "LU1").Should().BeEquivalentTo(new { CompletedPatients = 1, RemainingPatients = 0 });
        Machine(dashboard, "LU1").Days[2].Should().Be(new LuDashboardDayDto(s_day, 1, "08:00", "08:00"));
    }

    [TestCase(Open)]
    [TestCase(InProgress)]
    public async Task Handle_PatientWithOneUnfinishedTreatmentAmongCompletedOnes_IsStillRemaining(string unfinishedStatus)
    {
        await _database.SeedAsync(
            TestData.Appointment("2026-11-10T06:00:00Z", 101, status: Completed),
            TestData.Appointment("2026-11-10T07:00:00Z", 101, "3_Boost Treatment", unfinishedStatus),
            TestData.Appointment("2026-11-10T08:00:00Z", 101, "3_Boost Treatment", Completed));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        Machine(dashboard, "LU1").Should().BeEquivalentTo(new { CompletedPatients = 0, RemainingPatients = 1 });
    }

    [Test]
    public async Task Handle_PatientTreatedOnTwoMachines_IsCountedOncePerMachineAndOnceInTheTotal()
    {
        await _database.SeedAsync(
            TestData.Appointment("2026-11-10T06:00:00Z", 101, status: Completed, machineId: Lu1),
            TestData.Appointment("2026-11-10T09:00:00Z", 101, status: Open, machineId: Lu2));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Kpis.TreatmentPatients.Should().Be(1);
        Machine(dashboard, "LU1").Should().BeEquivalentTo(new { CompletedPatients = 1, RemainingPatients = 0 });
        Machine(dashboard, "LU2").Should().BeEquivalentTo(new { CompletedPatients = 0, RemainingPatients = 1 });
    }

    [Test]
    public async Task Handle_InterruptedPatientWithoutTreatment_IsCountedOnlyAsInterrupted()
    {
        await _database.SeedAsync(TestData.Appointment("2026-11-10T17:00:00Z", 103, PatientOnBreak));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Kpis.Should().Be(new LuDashboardKpisDto(0, 0, 0, 0, InterruptedPatients: 1));
        Machine(dashboard, "LU1").Should().BeEquivalentTo(new { CompletedPatients = 0, RemainingPatients = 0 });
        Machine(dashboard, "LU1").Days[2].Should().Be(new LuDashboardDayDto(s_day, 0, null, null));
    }

    [Test]
    public async Task Handle_AppointmentsOfTheNeighbouringDays_FillTheirDaysButNotTheNumbersOfTheSelectedDay()
    {
        await _database.SeedAsync(
            TestData.Appointment("2026-11-07T10:00:00Z", 301),
            TestData.Appointment("2026-11-08T10:00:00Z", 302),
            TestData.Appointment("2026-11-09T10:00:00Z", 303),
            TestData.Appointment("2026-11-11T10:00:00Z", 304),
            TestData.Appointment("2026-11-12T10:00:00Z", 305),
            TestData.Appointment("2026-11-12T11:30:00Z", 306),
            TestData.Appointment("2026-11-13T10:00:00Z", 307));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Kpis.TreatmentPatients.Should().Be(0);
        Machine(dashboard, "LU1").Should().BeEquivalentTo(new { CompletedPatients = 0, RemainingPatients = 0 });
        Machine(dashboard, "LU1").Days.Should().Equal(
            new LuDashboardDayDto(new DateOnly(2026, 11, 8), 1, "11:00", "11:00"),
            new LuDashboardDayDto(new DateOnly(2026, 11, 9), 1, "11:00", "11:00"),
            new LuDashboardDayDto(s_day, 0, null, null),
            new LuDashboardDayDto(new DateOnly(2026, 11, 11), 1, "11:00", "11:00"),
            new LuDashboardDayDto(new DateOnly(2026, 11, 12), 2, "11:00", "12:30"));
    }

    [Test]
    public async Task Handle_AppointmentsAroundMidnight_BelongToTheirDayInPrague()
    {
        await _database.SeedAsync(
            TestData.Appointment("2026-11-09T22:59:59Z", 401),
            TestData.Appointment("2026-11-09T23:00:00Z", 402),
            TestData.Appointment("2026-11-10T22:59:59Z", 403),
            TestData.Appointment("2026-11-10T23:00:00Z", 404));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Kpis.TreatmentPatients.Should().Be(2);
        Machine(dashboard, "LU1").Days.Select(day => day.PatientCount).Should().Equal(0, 1, 2, 1, 0);
        Machine(dashboard, "LU1").Days[2].Should().Be(new LuDashboardDayDto(s_day, 2, "00:00", "23:59"));
    }

    [Test]
    public async Task Handle_DayWhenSummerTimeStarts_SplitsTheDaysAtMidnightInPrague()
    {
        await _database.SeedAsync(
            TestData.Appointment("2026-03-28T22:59:00Z", 301),
            TestData.Appointment("2026-03-28T23:00:00Z", 302),
            TestData.Appointment("2026-03-29T21:59:00Z", 303),
            TestData.Appointment("2026-03-29T22:00:00Z", 304));

        LuDashboardDto dashboard = await HandleAsync(new DateOnly(2026, 3, 29));

        Machine(dashboard, "LU1").Days.Select(day => day.PatientCount).Should().Equal(0, 1, 2, 1, 0);
        Machine(dashboard, "LU1").Days[2].Should().Be(new LuDashboardDayDto(new DateOnly(2026, 3, 29), 2, "00:00", "23:59"));
    }

    [Test]
    public async Task Handle_DayWhenSummerTimeEnds_ShowsBothPassesOfTheRepeatedHour()
    {
        await _database.SeedAsync(
            TestData.Appointment("2026-10-25T00:30:00Z", 303),
            TestData.Appointment("2026-10-25T01:30:00Z", 304));

        LuDashboardDto dashboard = await HandleAsync(new DateOnly(2026, 10, 25));

        Machine(dashboard, "LU1").Days[2].Should().Be(new LuDashboardDayDto(new DateOnly(2026, 10, 25), 2, "02:30", "02:30"));
    }

    [Test]
    public async Task Handle_NamedMachineOutsideTheDefaultFive_FollowsThemInAlphabeticalOrder()
    {
        await _database.SeedAsync(
            TestData.Accelerator("lu7", externalId: "Halcyon_7"),
            TestData.Accelerator("LU6", externalId: "Halcyon_6"),
            TestData.Appointment("2026-11-10T08:00:00Z", 501, machineId: "Halcyon_7"),
            TestData.Appointment("2026-11-12T08:00:00Z", 502, machineId: "Halcyon_6"));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Machines.Select(machine => machine.MachineId).Should().Equal("LU1", "LU2", "LU3", "LU4", "LU5", "LU6", "lu7");
        Machine(dashboard, "lu7").Should().BeEquivalentTo(new { CompletedPatients = 0, RemainingPatients = 1 });
        dashboard.Kpis.TreatmentPatients.Should().Be(1);
    }

    [TestCase("")]
    [TestCase("   ")]
    public async Task Handle_MachineRegisteredWithoutAName_StaysOutOfTheDashboardUntilItIsNamed(string name)
    {
        await _database.SeedAsync(
            TestData.Accelerator(name, isActive: false, note: null, externalId: "Demo_External_LU"),
            TestData.Appointment("2026-11-10T08:00:00Z", 405, machineId: "Demo_External_LU"));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Kpis.TreatmentPatients.Should().Be(0);
        dashboard.Machines.Should().HaveCount(5);
    }

    [Test]
    public async Task Handle_MachineNameWithSpacesAround_IsShownTrimmed()
    {
        await _database.SeedAsync(
            TestData.Accelerator("  LU6 ", externalId: "Halcyon_6"),
            TestData.Appointment("2026-11-10T08:00:00Z", 501, machineId: "Halcyon_6"));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Machines.Select(machine => machine.MachineId).Should().EndWith("LU6");
    }

    [Test]
    public async Task Handle_TwoExternalMachinesWithTheSameNameInAnotherLetterCase_AreOneMachineOfTheDashboard()
    {
        await _database.SeedAsync(
            TestData.Accelerator("lu1", externalId: "TrueBeam_LU1_B"),
            TestData.Appointment("2026-11-10T06:00:00Z", 101, status: Completed, machineId: Lu1),
            TestData.Appointment("2026-11-10T08:00:00Z", 102, status: Open, machineId: "TrueBeam_LU1_B"));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Machines.Select(machine => machine.MachineId).Should().Equal("LU1", "LU2", "LU3", "LU4", "LU5");
        Machine(dashboard, "LU1").Should().BeEquivalentTo(new { CompletedPatients = 1, RemainingPatients = 1 });
    }

    [Test]
    public async Task Handle_ExternalIdentifierSharedByTwoCodebookRows_TakesTheNameOfTheOlderRow()
    {
        await _database.SeedAsync(TestData.Accelerator("LU1 duplicate", externalId: Lu1), TestData.Appointment("2026-11-10T06:00:00Z", 101));

        LuDashboardDto dashboard = await HandleAsync(s_day);

        dashboard.Machines.Should().HaveCount(5);
        Machine(dashboard, "LU1").RemainingPatients.Should().Be(1);
    }

    [Test]
    public void Constructor_NoDatabase_Throws()
    {
        Action create = () => _ = new GetLuDashboardHandler(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private static LuDashboardMachineDto Machine(LuDashboardDto dashboard, string name) =>
        dashboard.Machines.Single(machine => machine.MachineId == name);

    private async Task<LuDashboardDto> HandleAsync(DateOnly date)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetLuDashboardHandler(db).Handle(new GetLuDashboardQuery(date), CancellationToken.None);
    }

    /// <summary>
    /// The day of the acceptance scenario: patient 101 has a completed daily treatment and an open new start
    /// on LU1 and a completed pediatric treatment on LU2, patient 102 a completed stereotactic treatment on
    /// LU1, patient 103 is on a break and LU1 has a service slot in the evening.
    /// </summary>
    private Task SeedTypicalDayAsync() =>
        _database.SeedAsync(
            TestData.Appointment("2026-11-10T06:00:00.123Z", 101, DailyTreatment, Completed, Lu1),
            TestData.Appointment("2026-11-10T07:00:00Z", 101, NewStart, Open, Lu1),
            TestData.Appointment("2026-11-10T08:00:00Z", 102, Stereotactic, Completed, Lu1),
            TestData.Appointment("2026-11-10T06:00:00.123Z", 101, Pediatric, Completed, Lu2),
            TestData.Appointment("2026-11-10T17:00:00Z", 103, PatientOnBreak, Open, Lu1),
            TestData.Appointment("2026-11-10T18:00:00Z", 104, Service, Open, Lu1));
}
