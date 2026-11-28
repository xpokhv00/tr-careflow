namespace RT_CareFlow.Application.Common;

public static class LuActivityCatalog
{
    public const string Completed = "Completed";
    public const string PatientOnBreak = "Patient On Break";

    public static IReadOnlyList<string> Machines { get; } =
        Array.AsReadOnly(new[] { "TrueBeam_LU1", "TrueBeam_LU2", "TrueBeam_LU3", "TrueBeam_LU4", "TrueBeam_LU5" });

    public static bool IsMachine(string? machineId) => Machines.Contains(machineId);

    public static bool IsStatus(string? status) => status is Completed or "In Progress" or "Open";

    public static bool IsNewSetup(string? activity) => activity is "0_New Start CT" or "1_New Start";

    public static bool IsPediatric(string? activity) => activity is "8_ RT DETI";

    public static bool IsStereotactic(string? activity) => activity is "10_SBRT" or "10_STX" or "11_STX hlava";

    public static bool IsTreatment(string? activity) =>
        IsNewSetup(activity) || IsPediatric(activity) || IsStereotactic(activity) ||
        activity is "2_Daily Treatment" or "3_Boost Treatment" or "4_ZMENA KURZU" or
            "5_NESTANDARDNI FRAKCIONACE" or "9_PREPLANOVANY PAC." or "90_TBI";

    public static bool IsActivity(string? activity) => IsTreatment(activity) || activity is PatientOnBreak or "Service";
}
