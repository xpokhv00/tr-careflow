using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Domain.Interfaces;

public interface IWorkflowNotificationService
{
    void Stage(Serie series, WorkflowStepAssignedEvent evt);
}
