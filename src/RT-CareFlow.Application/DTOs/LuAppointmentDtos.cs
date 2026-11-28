using System.Text.Json.Serialization;

namespace RT_CareFlow.Application.DTOs;

public sealed class LuAppointmentPayload
{
    private string? _activityNameEnu;
    private string? _appointmentStatus;

    public string? AppointmentDateTime { get; init; }
    public int? DimPatientID { get; init; }
    public string? MachineId { get; init; }
    public string? ActivityName { get; init; }

    public string? ActivityNameENU
    {
        get => _activityNameEnu;
        init
        {
            _activityNameEnu = value;
            UsesNewContract = true;
        }
    }

    public string? AppointmentStatus
    {
        get => _appointmentStatus;
        init
        {
            _appointmentStatus = value;
            UsesNewContract = true;
        }
    }

    [JsonIgnore]
    public bool UsesNewContract { get; private set; }
}

public sealed record LuAppointmentKey(
    DateTime AppointmentUtc, string ActivityName, int DimPatientID, string MachineId)
{
    public bool Equals(LuAppointmentKey? other) =>
        other is not null && AppointmentUtc == other.AppointmentUtc &&
        ActivityName == other.ActivityName && DimPatientID == other.DimPatientID &&
        StringComparer.OrdinalIgnoreCase.Equals(MachineId, other.MachineId);

    public override int GetHashCode() =>
        HashCode.Combine(AppointmentUtc, ActivityName, DimPatientID,
            StringComparer.OrdinalIgnoreCase.GetHashCode(MachineId));
}

public sealed record LuAppointmentUpdate(LuAppointmentKey Key, string Status);
