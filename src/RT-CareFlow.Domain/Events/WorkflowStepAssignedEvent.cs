namespace RT_CareFlow.Domain.Events;

public record WorkflowStepAssignedEvent(
    string Action,
    int SerieID,
    string RodneCislo,
    string CourseId,
    int UzivatelID,
    string UzivatelFullName,
    string UzivatelRole,
    DateTime DatumCas
);
