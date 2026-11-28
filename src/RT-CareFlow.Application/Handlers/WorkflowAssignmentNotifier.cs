using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Queues the notification that a worker was assigned to a workflow step of a series.</summary>
internal sealed class WorkflowAssignmentNotifier
{
    private readonly IAppDbContext _db;
    private readonly IWorkflowNotificationService _notifications;

    public WorkflowAssignmentNotifier(IAppDbContext db, IWorkflowNotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    /// <summary>
    /// Queues one notification. The name and the role stated in it are those of the assigned worker;
    /// the role expected for the step is used only when the worker cannot be found.
    /// </summary>
    public async Task NotifyAsync(
        string action,
        UzivatelRole expectedRole,
        Serie series,
        string birthNumber,
        int assigneeId,
        DateTime? stepTime,
        CancellationToken cancellationToken)
    {
        Uzivatel? assignee = await _db.Uzivatele.FirstOrDefaultAsync(user => user.UzivatelID == assigneeId, cancellationToken);

        await _notifications.EnqueueAsync(
            new WorkflowStepAssignedEvent(
                action,
                series.SerieID,
                birthNumber,
                series.Name,
                assigneeId,
                assignee?.FullName.Trim() ?? string.Empty,
                (assignee?.Role ?? expectedRole).ToString(),
                stepTime ?? DateTime.UtcNow),
            cancellationToken);
    }
}
