using RT_CareFlow.Domain.Events;

namespace RT_CareFlow.Domain.Interfaces;

/// <summary>Queues notifications about workflow assignments for later delivery.</summary>
/// <example>
/// <code>
/// var assigned = new WorkflowStepAssignedEvent(
///     "planovani", series.SerieID, series.Pacient.RodneCislo, series.Name, userId, "", "Fyzik", DateTime.UtcNow);
/// await notifications.EnqueueAsync(assigned, cancellationToken);
/// </code>
/// </example>
public interface IWorkflowNotificationService
{
    /// <summary>Stores the notification so that it is delivered even if the delivery cannot happen right now.</summary>
    /// <param name="evt">The assignment to notify about.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the notification is stored.</returns>
    Task EnqueueAsync(WorkflowStepAssignedEvent evt, CancellationToken ct = default);
}
