using System.Text.Json.Serialization;

namespace RT_CareFlow.Application.DTOs;

/// <summary>
/// One appointment on a treatment machine as an external system sends it. Two shapes are accepted:
/// the appointment feed (<see cref="ActivityNameENU"/> and <see cref="AppointmentStatus"/>), whose rows
/// are validated and update the stored appointment, and the older shape with <see cref="ActivityName"/>,
/// whose rows are stored as they come.
/// </summary>
public sealed class LuAppointmentPayload
{
    private string? _activityNameEnu;
    private string? _appointmentStatus;

    /// <summary>
    /// Gets the scheduled time of the appointment. The appointment feed requires ISO 8601 with an explicit
    /// offset, for example <c>2026-11-10T07:00:00+01:00</c>.
    /// </summary>
    public string? AppointmentDateTime { get; init; }

    /// <summary>Gets the identifier of the patient in the external system; the appointment feed requires a positive number.</summary>
    public int? DimPatientID { get; init; }

    /// <summary>
    /// Gets the identifier of the treatment machine in the external system, for example <c>TrueBeam_LU1</c>;
    /// at most 50 characters.
    /// </summary>
    public string? MachineId { get; init; }

    /// <summary>Gets the name of the activity in the older shape of the request.</summary>
    public string? ActivityName { get; init; }

    /// <summary>
    /// Gets the name of the activity in the appointment feed; it has to be one of the names of the
    /// activity codebook, for example <c>2_Daily Treatment</c>.
    /// </summary>
    public string? ActivityNameENU
    {
        get => _activityNameEnu;
        init
        {
            _activityNameEnu = value;
            UsesNewContract = true;
        }
    }

    /// <summary>Gets the status of the appointment in the appointment feed: <c>Completed</c>, <c>In Progress</c> or <c>Open</c>.</summary>
    public string? AppointmentStatus
    {
        get => _appointmentStatus;
        init
        {
            _appointmentStatus = value;
            UsesNewContract = true;
        }
    }

    /// <summary>
    /// Gets a value indicating whether the row was sent in the shape of the appointment feed: it names
    /// <see cref="ActivityNameENU"/> or <see cref="AppointmentStatus"/>, even with an empty value.
    /// </summary>
    [JsonIgnore]
    public bool UsesNewContract { get; private set; }
}

/// <summary>
/// What makes an appointment of the feed unique. Two keys are the same appointment when all four values
/// match; the machine identifier is compared without regard to the letter case.
/// </summary>
/// <param name="AppointmentUtc">The scheduled time in UTC.</param>
/// <param name="ActivityName">The name of the activity.</param>
/// <param name="DimPatientID">The identifier of the patient in the external system.</param>
/// <param name="MachineId">The identifier of the treatment machine in the external system.</param>
public sealed record LuAppointmentKey(DateTime AppointmentUtc, string ActivityName, int DimPatientID, string MachineId)
{
    /// <summary>Tells whether the other key is the same appointment.</summary>
    /// <param name="other">The key to compare with.</param>
    /// <returns><c>true</c> when the keys identify the same appointment.</returns>
    public bool Equals(LuAppointmentKey? other) =>
        other is not null
        && AppointmentUtc == other.AppointmentUtc
        && string.Equals(ActivityName, other.ActivityName, StringComparison.Ordinal)
        && DimPatientID == other.DimPatientID
        && StringComparer.OrdinalIgnoreCase.Equals(MachineId, other.MachineId);

    /// <inheritdoc />
    public override int GetHashCode() =>
        HashCode.Combine(AppointmentUtc, ActivityName, DimPatientID, StringComparer.OrdinalIgnoreCase.GetHashCode(MachineId));
}

/// <summary>One validated row of the appointment feed: the appointment and the status to store for it.</summary>
/// <param name="Key">The appointment.</param>
/// <param name="Status">The status of the appointment.</param>
public sealed record LuAppointmentUpdate(LuAppointmentKey Key, string Status);
