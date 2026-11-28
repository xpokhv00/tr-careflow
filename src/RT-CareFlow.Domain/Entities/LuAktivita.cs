namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// One scheduled activity on a treatment machine (LU1–LU5) reported by an external system.
/// The activities are the raw data for the dashboard of the operation of the machines.
/// </summary>
public class LuAktivita
{
    /// <summary>Gets or sets the primary key.</summary>
    public int LuAktivitaID { get; set; }

    /// <summary>Gets or sets the scheduled time of the appointment; rows of the appointment feed store it in UTC.</summary>
    public DateTime AppointmentDateTime { get; set; }

    /// <summary>Gets or sets the time when the activity really started.</summary>
    public DateTime? ActivityStartDateTime { get; set; }

    /// <summary>Gets or sets the time when the activity really ended.</summary>
    public DateTime? ActivityEndDateTime { get; set; }

    /// <summary>Gets or sets the name of the activity as used by the external system.</summary>
    public string ActivityName { get; set; } = default!;

    /// <summary>Gets or sets the identifier of the patient in the external system.</summary>
    public int DimPatientID { get; set; }

    /// <summary>Gets or sets the first name of the patient.</summary>
    public string? PatientFirstName { get; set; }

    /// <summary>Gets or sets the state of the appointment as reported by the external system.</summary>
    public string? AppointmentStatus { get; set; }

    /// <summary>
    /// Gets or sets the identifier of the treatment machine as the external system sends it, for example
    /// "TrueBeam_LU1". The accelerator codebook maps it to the machine through its external identifier.
    /// </summary>
    public string MachineId { get; set; } = default!;

    /// <summary>
    /// Gets or sets a value indicating whether the row came through the validated appointment feed.
    /// Only such rows are unique per appointment and count in the dashboard of the machines.
    /// </summary>
    public bool IsAriaFeedAppointment { get; set; }

    /// <summary>Gets or sets the identifier of the responsible oncologist in the external system.</summary>
    public int? OncologistSer { get; set; }

    /// <summary>Gets or sets the timestamp when the activity was stored here.</summary>
    public DateTime VytvorenoDatumCas { get; set; }
}
