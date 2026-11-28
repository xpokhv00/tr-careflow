namespace RT_CareFlow.Application.DTOs;

/// <summary>
/// The dashboard of the treatment machines for one day: the numbers of patients of that day and, per
/// machine, the progress of the day and the load of the five days around it. It carries totals only,
/// never the identifiers of patients. All days are calendar days in the Europe/Prague time zone.
/// </summary>
/// <param name="Date">The selected day.</param>
/// <param name="Dates">The five days shown for every machine: two days before the selected day to two days after it.</param>
/// <param name="Kpis">The numbers of patients of the selected day.</param>
/// <param name="Machines">The machines LU1 to LU5 and after them any other named machine with appointments in the five days.</param>
public sealed record LuDashboardDto(
    DateOnly Date,
    IReadOnlyList<DateOnly> Dates,
    LuDashboardKpisDto Kpis,
    IReadOnlyList<LuDashboardMachineDto> Machines);

/// <summary>
/// The numbers of distinct patients of the selected day over all machines. The groups overlap: a new
/// setup, a pediatric or a stereotactic treatment is counted among the treated patients too.
/// </summary>
/// <param name="TreatmentPatients">Patients with a treatment appointment.</param>
/// <param name="NewSetups">Patients who start their treatment (a new setup).</param>
/// <param name="PediatricPatients">Children with a treatment appointment.</param>
/// <param name="StereotacticPatients">Patients with a stereotactic treatment.</param>
/// <param name="InterruptedPatients">Patients whose treatment is interrupted.</param>
public sealed record LuDashboardKpisDto(
    int TreatmentPatients,
    int NewSetups,
    int PediatricPatients,
    int StereotacticPatients,
    int InterruptedPatients);

/// <summary>One treatment machine in the dashboard.</summary>
/// <param name="MachineId">The name of the machine in the accelerator codebook, for example "LU1".</param>
/// <param name="CompletedPatients">Patients of the selected day whose treatment appointments on the machine are all completed.</param>
/// <param name="RemainingPatients">Patients of the selected day with at least one treatment appointment on the machine that is not completed yet.</param>
/// <param name="Days">The load of the machine on each of the five days, in the order of <see cref="LuDashboardDto.Dates"/>.</param>
public sealed record LuDashboardMachineDto(
    string MachineId,
    int CompletedPatients,
    int RemainingPatients,
    IReadOnlyList<LuDashboardDayDto> Days);

/// <summary>The load of one machine on one day.</summary>
/// <param name="Date">The day.</param>
/// <param name="PatientCount">The number of distinct patients with a treatment appointment.</param>
/// <param name="FirstScheduledTime">The scheduled time of the first treatment appointment as <c>HH:mm</c>; missing on a day without treatments.</param>
/// <param name="LastScheduledTime">The scheduled time of the last treatment appointment as <c>HH:mm</c>; missing on a day without treatments.</param>
public sealed record LuDashboardDayDto(
    DateOnly Date,
    int PatientCount,
    string? FirstScheduledTime,
    string? LastScheduledTime);
