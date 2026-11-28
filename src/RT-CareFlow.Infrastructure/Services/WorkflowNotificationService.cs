using System.Text.Json;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Services;

/// <summary>
/// Queues workflow notifications in the outbox table. <see cref="OutboxDispatcherService"/> delivers them later.
/// </summary>
public class WorkflowNotificationService : IWorkflowNotificationService
{
    private readonly IAppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="WorkflowNotificationService"/> class.</summary>
    /// <param name="db">The database context.</param>
    public WorkflowNotificationService(IAppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <inheritdoc />
    public async Task EnqueueAsync(WorkflowStepAssignedEvent evt, CancellationToken ct = default)
    {
        var outbox = new OutboxZaznam
        {
            Action = evt.Action,
            SerieID = evt.SerieID,
            UzivatelID = evt.UzivatelID,
            Payload = JsonSerializer.Serialize(evt),
            DeliveryAttempts = 0,
            Delivered = false,
            DatumCas = DateTime.UtcNow,
        };

        _db.OutboxZaznamy.Add(outbox);
        await _db.SaveChangesAsync(ct);
    }
}
