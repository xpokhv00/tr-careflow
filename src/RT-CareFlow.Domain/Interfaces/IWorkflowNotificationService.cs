using RT_CareFlow.Domain.Events;

namespace RT_CareFlow.Domain.Interfaces;

public interface IWorkflowNotificationService
{
    Task EnqueueAsync(WorkflowStepAssignedEvent evt, CancellationToken ct = default);
}
