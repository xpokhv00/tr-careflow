using System.Text.Json;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Tests.DTOs;

[TestFixture]
public class LuAppointmentDtosTests
{
    /// <summary>The serializer settings of the API for request bodies: member names in any letter case.</summary>
    private static readonly JsonSerializerOptions s_apiJson = new(JsonSerializerDefaults.Web);

    private static readonly DateTime s_appointmentUtc = new(2026, 11, 10, 6, 0, 0, DateTimeKind.Utc);

    [Test]
    public void LuAppointmentPayload_RowOfTheAppointmentFeed_IsReadWithEveryMember()
    {
        const string Json = """
            {
              "AppointmentDateTime": "2026-11-10T07:00:00+01:00",
              "ActivityNameENU": "2_Daily Treatment",
              "DimPatientID": 101,
              "AppointmentStatus": "Open",
              "MachineId": "TrueBeam_LU1"
            }
            """;

        LuAppointmentPayload row = JsonSerializer.Deserialize<LuAppointmentPayload>(Json, s_apiJson)!;

        row.Should().BeEquivalentTo(new
        {
            AppointmentDateTime = "2026-11-10T07:00:00+01:00",
            ActivityNameENU = "2_Daily Treatment",
            DimPatientID = 101,
            AppointmentStatus = "Open",
            MachineId = "TrueBeam_LU1",
            ActivityName = (string?)null,
            UsesNewContract = true,
        });
    }

    [Test]
    public void LuAppointmentPayload_RowInCamelCase_IsReadTheSame()
    {
        const string Json = """
            { "appointmentDateTime": "2026-11-10T07:00:00+01:00", "activityNameENU": "2_Daily Treatment", "dimPatientID": 101, "appointmentStatus": "Open", "machineId": "TrueBeam_LU1" }
            """;

        LuAppointmentPayload row = JsonSerializer.Deserialize<LuAppointmentPayload>(Json, s_apiJson)!;

        row.Should().BeEquivalentTo(new { ActivityNameENU = "2_Daily Treatment", AppointmentStatus = "Open", DimPatientID = 101, UsesNewContract = true });
    }

    [Test]
    public void LuAppointmentPayload_RowInTheOlderShape_DoesNotUseTheNewContract()
    {
        const string Json = """
            { "appointmentDateTime": "2026-11-10T07:00:00Z", "activityName": "RT Treatment", "dimPatientID": 105, "machineId": "LINAC-1" }
            """;

        LuAppointmentPayload row = JsonSerializer.Deserialize<LuAppointmentPayload>(Json, s_apiJson)!;

        row.Should().BeEquivalentTo(new { ActivityName = "RT Treatment", ActivityNameENU = (string?)null, UsesNewContract = false });
    }

    [TestCase("""{ "activityNameENU": null }""")]
    [TestCase("""{ "appointmentStatus": null }""")]
    [TestCase("""{ "activityNameENU": "" }""")]
    public void LuAppointmentPayload_FeedMemberNamedEvenWithoutAValue_UsesTheNewContract(string json)
    {
        LuAppointmentPayload row = JsonSerializer.Deserialize<LuAppointmentPayload>(json, s_apiJson)!;

        row.UsesNewContract.Should().BeTrue();
    }

    [Test]
    public void LuAppointmentPayload_Serialized_DoesNotExposeWhichContractItUses()
    {
        var row = new LuAppointmentPayload { ActivityNameENU = "2_Daily Treatment" };

        string json = JsonSerializer.Serialize(row, s_apiJson);

        json.Should().NotContain("usesNewContract");
    }

    [Test]
    public void LuAppointmentKey_SameAppointmentWithMachineInAnotherLetterCase_IsEqualWithTheSameHashCode()
    {
        var key = new LuAppointmentKey(s_appointmentUtc, "2_Daily Treatment", 101, "TrueBeam_LU1");
        var sameAppointment = new LuAppointmentKey(s_appointmentUtc, "2_Daily Treatment", 101, "TRUEBEAM_lu1");

        bool equal = key.Equals(sameAppointment);

        equal.Should().BeTrue();
        sameAppointment.GetHashCode().Should().Be(key.GetHashCode());
    }

    [Test]
    public void LuAppointmentKey_ActivityInAnotherLetterCase_IsAnotherAppointment()
    {
        var key = new LuAppointmentKey(s_appointmentUtc, "2_Daily Treatment", 101, "TrueBeam_LU1");
        var other = new LuAppointmentKey(s_appointmentUtc, "2_DAILY TREATMENT", 101, "TrueBeam_LU1");

        bool equal = key.Equals(other);

        equal.Should().BeFalse();
    }

    [Test]
    public void LuAppointmentKey_AnotherTimePatientOrMachine_IsAnotherAppointment()
    {
        var key = new LuAppointmentKey(s_appointmentUtc, "2_Daily Treatment", 101, "TrueBeam_LU1");
        LuAppointmentKey[] others =
        [
            key with { AppointmentUtc = s_appointmentUtc.AddTicks(1) },
            key with { DimPatientID = 102 },
            key with { MachineId = "TrueBeam_LU2" },
        ];

        IEnumerable<bool> equal = others.Select(key.Equals);

        equal.Should().AllBeEquivalentTo(false);
    }

    [Test]
    public void LuAppointmentKey_ComparedWithNothing_IsNotEqual()
    {
        var key = new LuAppointmentKey(s_appointmentUtc, "2_Daily Treatment", 101, "TrueBeam_LU1");

        bool equal = key.Equals(null);

        equal.Should().BeFalse();
    }

    [Test]
    public void LuAppointmentKey_UsedAsDictionaryKey_FindsTheAppointmentWhateverTheLetterCaseOfTheMachine()
    {
        var stored = new Dictionary<LuAppointmentKey, string>
        {
            [new LuAppointmentKey(s_appointmentUtc, "2_Daily Treatment", 101, "TrueBeam_LU1")] = "Open",
        };

        bool found = stored.TryGetValue(new LuAppointmentKey(s_appointmentUtc, "2_Daily Treatment", 101, "truebeam_lu1"), out string? status);

        found.Should().BeTrue();
        status.Should().Be("Open");
    }
}
