namespace RT_CareFlow.Domain.Entities;

public class LuAktivita
{
    public int LuAktivitaID { get; set; }
    public DateTime AppointmentDateTime { get; set; }
    public DateTime? ActivityStartDateTime { get; set; }
    public DateTime? ActivityEndDateTime { get; set; }
    public string ActivityName { get; set; } = default!;
    public int DimPatientID { get; set; }
    public string? PatientFirstName { get; set; }
    public string? AppointmentStatus { get; set; }
    public string MachineId { get; set; } = default!;
    public bool IsAriaFeedAppointment { get; set; }
    public int? OncologistSer { get; set; }
    public DateTime VytvorenoDatumCas { get; set; }
}
