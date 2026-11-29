using System.Text.Json;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Services;

public class WorkflowNotificationService : IWorkflowNotificationService
{
    private readonly IAppDbContext _db;

    public WorkflowNotificationService(IAppDbContext db) => _db = db;

    public void Stage(Serie series, WorkflowStepAssignedEvent evt)
    {
        var outbox = new OutboxZaznam
        {
            Action = evt.Action,
            Serie = series,
            UzivatelID = evt.UzivatelID,
            Payload = JsonSerializer.Serialize(evt),
            DeliveryAttempts = 0,
            Delivered = false,
            DatumCas = DateTime.UtcNow
        };

        _db.OutboxZaznamy.Add(outbox);
    }
}
