namespace RT_CareFlow.Domain.Events;

/// <summary>
/// Raised when a worker is assigned to a workflow step of a series (download, contouring or planning).
/// The event is stored in the outbox as JSON and later delivered to the assigned worker.
/// </summary>
/// <param name="Action">The workflow step; one of <see cref="WorkflowStepAction"/>.</param>
/// <param name="SerieID">The identifier of the series.</param>
/// <param name="RodneCislo">The birth number of the patient of the series.</param>
/// <param name="CourseId">The name of the series the step belongs to.</param>
/// <param name="UzivatelID">The identifier of the assigned worker.</param>
/// <param name="UzivatelFullName">The full name of the assigned worker.</param>
/// <param name="UzivatelRole">The role of the assigned worker ("Lekar" or "Fyzik").</param>
/// <param name="DatumCas">The time of the step; the time of the assignment when the step has none.</param>
public record WorkflowStepAssignedEvent(
    string Action,
    int SerieID,
    string RodneCislo,
    string CourseId,
    int UzivatelID,
    string UzivatelFullName,
    string UzivatelRole,
    DateTime DatumCas);
