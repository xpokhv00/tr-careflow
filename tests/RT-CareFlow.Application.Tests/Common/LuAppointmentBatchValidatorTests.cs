using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Tests.Common;

[TestFixture]
public class LuAppointmentBatchValidatorTests
{
    private const string Machine = "TrueBeam_LU1";
    private const string DailyTreatment = "2_Daily Treatment";
    private const int PatientId = 101;

    private static readonly DateTime s_sevenInPragueAsUtc = new(2026, 11, 10, 6, 0, 0, DateTimeKind.Utc);

    [Test]
    public void Validate_ValidRow_BecomesOneUpdateWithTheTimeInUtc()
    {
        LuAppointmentPayload[] batch = [Row()];

        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().BeEmpty();
        LuAppointmentUpdate update = updates.Should().ContainSingle().Subject;
        update.Should().Be(new LuAppointmentUpdate(new LuAppointmentKey(s_sevenInPragueAsUtc, DailyTreatment, PatientId, Machine), "Open"));
        update.Key.AppointmentUtc.Kind.Should().Be(DateTimeKind.Utc);
    }

    [TestCase("2026-11-10T07:00:00+01:00")]
    [TestCase("2026-11-10T06:00:00Z")]
    [TestCase("2026-11-10T06:00:00.000Z")]
    [TestCase("2026-11-10T01:00:00-05:00")]
    public void Validate_SameInstantWrittenWithAnotherOffset_GivesTheSameKey(string timestamp)
    {
        LuAppointmentPayload[] batch = [Row(timestamp)];

        (IReadOnlyList<LuAppointmentUpdate> updates, _) = LuAppointmentBatchValidator.Validate(batch);

        updates.Should().ContainSingle().Which.Key.AppointmentUtc.Should().Be(s_sevenInPragueAsUtc);
    }

    [Test]
    public void Validate_TimestampWithFractionOfASecond_KeepsTheFullPrecision()
    {
        LuAppointmentPayload[] batch = [Row("2026-11-10T07:00:00.1234567+01:00")];

        (IReadOnlyList<LuAppointmentUpdate> updates, _) = LuAppointmentBatchValidator.Validate(batch);

        updates.Should().ContainSingle().Which.Key.AppointmentUtc.Should().Be(s_sevenInPragueAsUtc.AddTicks(1234567));
    }

    [TestCase("2026-11-10T07:00:00", Description = "no offset")]
    [TestCase("2026-11-10 07:00:00+01:00", Description = "space instead of T")]
    [TestCase("2026-11-10T07:00+01:00", Description = "no seconds")]
    [TestCase("10.11.2026 07:00:00+01:00")]
    [TestCase("2026-11-10T07:00:00+0100", Description = "offset without the colon")]
    [TestCase("2026-13-10T07:00:00+01:00", Description = "month 13")]
    [TestCase("2026-11-10")]
    [TestCase("")]
    [TestCase(null)]
    public void Validate_TimestampThatIsNotIsoWithAnOffset_IsReportedForItsRow(string? timestamp)
    {
        LuAppointmentPayload[] batch = [Row(timestamp)];

        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        updates.Should().BeEmpty();
        errors.Should().ContainKey("[0]").WhoseValue.Should().Equal("AppointmentDateTime must be an ISO 8601 timestamp with an explicit offset.");
    }

    [TestCase("Overeni")]
    [TestCase("2_daily treatment")]
    [TestCase("")]
    [TestCase(null)]
    public void Validate_ActivityOutsideTheCodebook_IsReportedForItsRow(string? activity)
    {
        LuAppointmentPayload[] batch = [Row(activity: activity)];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainKey("[0]").WhoseValue.Should().Equal("ActivityNameENU is outside the LU activity codebook.");
    }

    [TestCase(0)]
    [TestCase(-5)]
    [TestCase(null)]
    public void Validate_PatientIdentifierThatIsNotPositive_IsReportedForItsRow(int? patientId)
    {
        LuAppointmentPayload[] batch = [Row(patientId: patientId)];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainKey("[0]").WhoseValue.Should().Equal("DimPatientID must be a positive integer.");
    }

    [TestCase("Cancelled")]
    [TestCase("open")]
    [TestCase("")]
    [TestCase(null)]
    public void Validate_StatusOutsideTheFeed_IsReportedForItsRow(string? status)
    {
        LuAppointmentPayload[] batch = [Row(status: status)];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainKey("[0]").WhoseValue.Should().Equal("AppointmentStatus must be Completed, In Progress, or Open.");
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void Validate_MachineIdentifierMissing_IsReportedForItsRow(string? machineId)
    {
        LuAppointmentPayload[] batch = [Row(machineId: machineId)];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainKey("[0]").WhoseValue.Should().Equal("MachineId must contain an external machine ID of up to 50 characters.");
    }

    [Test]
    public void Validate_MachineIdentifierOfFiftyCharacters_IsAccepted()
    {
        string longestMachineId = new('M', 50);
        LuAppointmentPayload[] batch = [Row(machineId: longestMachineId)];

        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().BeEmpty();
        updates.Should().ContainSingle().Which.Key.MachineId.Should().Be(longestMachineId);
    }

    [Test]
    public void Validate_MachineIdentifierOfFiftyOneCharacters_IsReportedForItsRow()
    {
        LuAppointmentPayload[] batch = [Row(machineId: new string('M', 51))];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainKey("[0]");
    }

    [Test]
    public void Validate_MachineIdentifierWithSpacesAround_IsTrimmed()
    {
        LuAppointmentPayload[] batch = [Row(machineId: "  TrueBeam_LU1 ")];

        (IReadOnlyList<LuAppointmentUpdate> updates, _) = LuAppointmentBatchValidator.Validate(batch);

        updates.Should().ContainSingle().Which.Key.MachineId.Should().Be(Machine);
    }

    [Test]
    public void Validate_RowWithSeveralMistakes_ReportsEveryOneOfThem()
    {
        LuAppointmentPayload[] batch = [Row(timestamp: "2026-11-10T07:00:00", activity: "Overeni", patientId: 0, status: "Cancelled", machineId: " ")];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainKey("[0]").WhoseValue.Should().Equal(
            "AppointmentDateTime must be an ISO 8601 timestamp with an explicit offset.",
            "ActivityNameENU is outside the LU activity codebook.",
            "DimPatientID must be a positive integer.",
            "AppointmentStatus must be Completed, In Progress, or Open.",
            "MachineId must contain an external machine ID of up to 50 characters.");
    }

    [Test]
    public void Validate_MissingRow_IsReportedForItsPosition()
    {
        LuAppointmentPayload?[] batch = [Row(), null];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainSingle().Which.Should().BeEquivalentTo(
            new KeyValuePair<string, string[]>("[1]", ["An appointment object is required."]));
    }

    [Test]
    public void Validate_InvalidRowAmongValidOnes_IsKeyedByItsPositionAndTheValidRowsAreStillReturned()
    {
        LuAppointmentPayload[] batch = [Row(patientId: 101), Row(patientId: 102), Row(patientId: 103, status: "Cancelled"), Row(patientId: 104)];

        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Keys.Should().Equal("[2]");
        updates.Select(update => update.Key.DimPatientID).Should().Equal(101, 102, 104);
    }

    [Test]
    public void Validate_SameAppointmentTwiceWithTheSameStatus_IsCollapsedToOneUpdate()
    {
        LuAppointmentPayload[] batch = [Row("2026-11-10T07:00:00+01:00"), Row("2026-11-10T06:00:00Z")];

        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().BeEmpty();
        updates.Should().ContainSingle();
    }

    [Test]
    public void Validate_SameAppointmentTwiceWithDifferentStatuses_ReportsTheSecondRowAsConflict()
    {
        LuAppointmentPayload[] batch = [Row(status: "Open"), Row(status: "Completed")];

        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().ContainSingle().Which.Should().BeEquivalentTo(
            new KeyValuePair<string, string[]>("[1]", ["Conflicting statuses for the same appointment in this batch."]));
        updates.Should().ContainSingle().Which.Status.Should().Be("Open");
    }

    [Test]
    public void Validate_SameAppointmentForMachineWrittenInAnotherLetterCase_IsTheSameAppointment()
    {
        LuAppointmentPayload[] batch = [Row(machineId: "TrueBeam_LU1", status: "Open"), Row(machineId: "TRUEBEAM_lu1", status: "Completed")];

        (_, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Keys.Should().Equal("[1]");
    }

    [TestCase("2026-11-10T07:00:00.001+01:00", DailyTreatment, PatientId, Machine, Description = "another time")]
    [TestCase("2026-11-10T07:00:00+01:00", "3_Boost Treatment", PatientId, Machine, Description = "another activity")]
    [TestCase("2026-11-10T07:00:00+01:00", DailyTreatment, 102, Machine, Description = "another patient")]
    [TestCase("2026-11-10T07:00:00+01:00", DailyTreatment, PatientId, "TrueBeam_LU2", Description = "another machine")]
    public void Validate_RowsThatDifferInOnePartOfTheKey_AreSeparateAppointments(string timestamp, string activity, int patientId, string machineId)
    {
        LuAppointmentPayload[] batch = [Row(status: "Open"), Row(timestamp, activity, patientId, "Completed", machineId)];

        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate(batch);

        errors.Should().BeEmpty();
        updates.Should().HaveCount(2);
    }

    [Test]
    public void Validate_EmptyBatch_HasNoUpdatesAndNoErrors()
    {
        (IReadOnlyList<LuAppointmentUpdate> updates, Dictionary<string, string[]> errors) = LuAppointmentBatchValidator.Validate([]);

        updates.Should().BeEmpty();
        errors.Should().BeEmpty();
    }

    [Test]
    public void Validate_NoBatch_Throws()
    {
        Action validate = () => LuAppointmentBatchValidator.Validate(null!);

        validate.Should().Throw<ArgumentNullException>();
    }

    private static LuAppointmentPayload Row(
        string? timestamp = "2026-11-10T07:00:00+01:00",
        string? activity = DailyTreatment,
        int? patientId = PatientId,
        string? status = "Open",
        string? machineId = Machine) =>
        new()
        {
            AppointmentDateTime = timestamp,
            ActivityNameENU = activity,
            DimPatientID = patientId,
            AppointmentStatus = status,
            MachineId = machineId,
        };
}
