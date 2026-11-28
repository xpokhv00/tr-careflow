namespace RT_CareFlow.Application.Common;

/// <summary>
/// The codebook of the appointment feed of the treatment machines: the appointment statuses and the
/// activity names the feed may send, and the groups of activities the dashboard counts.
/// All values are compared exactly, including the letter case and the spaces.
/// </summary>
/// <example>
/// <code>
/// bool counts = LuActivityCatalog.IsTreatment(row.ActivityName) &amp;&amp; LuActivityCatalog.IsStatus(row.AppointmentStatus);
/// </code>
/// </example>
public static class LuActivityCatalog
{
    /// <summary>The status of an appointment that took place.</summary>
    public const string Completed = "Completed";

    /// <summary>The activity that marks a patient whose treatment is interrupted.</summary>
    public const string PatientOnBreak = "Patient On Break";

    private const string InProgress = "In Progress";
    private const string Open = "Open";
    private const string Service = "Service";

    /// <summary>Tells whether the value is one of the appointment statuses of the feed.</summary>
    /// <param name="status">The status to check.</param>
    /// <returns><c>true</c> for <c>Completed</c>, <c>In Progress</c> and <c>Open</c>.</returns>
    public static bool IsStatus(string? status) => status is Completed or InProgress or Open;

    /// <summary>Tells whether the activity is the first treatment of a patient on the machine (a new setup).</summary>
    /// <param name="activity">The activity name to check.</param>
    /// <returns><c>true</c> for the new-start activities.</returns>
    public static bool IsNewSetup(string? activity) => activity is "0_New Start CT" or "1_New Start";

    /// <summary>Tells whether the activity is a treatment of a child.</summary>
    /// <param name="activity">The activity name to check.</param>
    /// <returns><c>true</c> for the pediatric activity.</returns>
    public static bool IsPediatric(string? activity) => activity is "8_ RT DETI";

    /// <summary>Tells whether the activity is a stereotactic treatment.</summary>
    /// <param name="activity">The activity name to check.</param>
    /// <returns><c>true</c> for the stereotactic activities.</returns>
    public static bool IsStereotactic(string? activity) => activity is "10_SBRT" or "10_STX" or "11_STX hlava";

    /// <summary>
    /// Tells whether the activity is a treatment of a patient. The new setups, the pediatric and the
    /// stereotactic treatments are treatments too, so the groups overlap.
    /// </summary>
    /// <param name="activity">The activity name to check.</param>
    /// <returns><c>true</c> for every treatment activity.</returns>
    public static bool IsTreatment(string? activity) =>
        IsNewSetup(activity) || IsPediatric(activity) || IsStereotactic(activity)
        || activity is "2_Daily Treatment" or "3_Boost Treatment" or "4_ZMENA KURZU"
            or "5_NESTANDARDNI FRAKCIONACE" or "9_PREPLANOVANY PAC." or "90_TBI";

    /// <summary>Tells whether the feed may send the activity at all.</summary>
    /// <param name="activity">The activity name to check.</param>
    /// <returns><c>true</c> for the treatments, the interrupted treatment and the service of the machine.</returns>
    public static bool IsActivity(string? activity) => IsTreatment(activity) || activity is PatientOnBreak or Service;
}
