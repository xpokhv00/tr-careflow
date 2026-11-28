namespace RT_CareFlow.Domain.Events;

/// <summary>
/// Names of the workflow steps a worker can be assigned to, as carried by
/// <see cref="WorkflowStepAssignedEvent.Action"/> and stored in the outbox.
/// </summary>
public static class WorkflowStepAction
{
    /// <summary>A physicist downloads the data of the series.</summary>
    public const string Download = "stazeni";

    /// <summary>A doctor contours the series.</summary>
    public const string Contouring = "konturace";

    /// <summary>A physicist plans the series.</summary>
    public const string Planning = "planovani";
}
