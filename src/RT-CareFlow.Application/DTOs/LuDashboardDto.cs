namespace RT_CareFlow.Application.DTOs;

public sealed record LuDashboardDto(
    DateOnly Date,
    IReadOnlyList<DateOnly> Dates,
    LuDashboardKpisDto Kpis,
    IReadOnlyList<LuDashboardMachineDto> Machines);

public sealed record LuDashboardKpisDto(
    int TreatmentPatients,
    int NewSetups,
    int PediatricPatients,
    int StereotacticPatients,
    int InterruptedPatients);

public sealed record LuDashboardMachineDto(
    string MachineId,
    int CompletedPatients,
    int RemainingPatients,
    IReadOnlyList<LuDashboardDayDto> Days);

public sealed record LuDashboardDayDto(
    DateOnly Date, int PatientCount, string? FirstScheduledTime, string? LastScheduledTime);
