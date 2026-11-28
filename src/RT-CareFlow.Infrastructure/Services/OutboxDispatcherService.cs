using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Services;

public class OutboxDispatcherService : BackgroundService
{
    private static readonly TimeSpan _interval = TimeSpan.FromSeconds(30);
    private const int MaxAttempts = 3;

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<OutboxDispatcherService> _logger;

    public OutboxDispatcherService(IServiceScopeFactory scopeFactory, ILogger<OutboxDispatcherService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("OutboxDispatcher started");
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await DispatchPendingAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "OutboxDispatcher tick failed");
            }

            await Task.Delay(_interval, stoppingToken);
        }
    }

    private async Task DispatchPendingAsync(CancellationToken ct)
    {
        await using var scope = _scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var emailSender = scope.ServiceProvider.GetRequiredService<IEmailSender>();

        var pending = await db.OutboxZaznamy
            .Include(o => o.Uzivatel)
            .Where(o => !o.Delivered && o.DeliveryAttempts < MaxAttempts)
            .OrderBy(o => o.DatumCas)
            .Take(50)
            .ToListAsync(ct);

        if (pending.Count == 0) return;

        _logger.LogDebug("OutboxDispatcher processing {Count} records", pending.Count);

        foreach (var record in pending)
        {
            var email = record.Uzivatel?.Email;
            if (string.IsNullOrWhiteSpace(email))
            {
                // No email address — mark delivered so it doesn't keep retrying
                record.Delivered = true;
                record.DeliveredAt = DateTime.UtcNow;
                record.SentAt = DateTime.UtcNow;
                record.Error = "No email address on user — skipped";
                continue;
            }

            try
            {
                var evt = JsonSerializer.Deserialize<WorkflowStepAssignedEvent>(record.Payload);
                var (subject, body) = BuildEmail(evt! with { SerieID = record.SerieID }, record.Action);

                await emailSender.SendAsync(email, subject, body, ct);

                record.SentAt = DateTime.UtcNow;
                record.Delivered = true;
                record.DeliveredAt = DateTime.UtcNow;
            }
            catch (Exception ex)
            {
                record.DeliveryAttempts++;
                record.Error = ex.Message;
                _logger.LogWarning(ex, "Failed to send outbox {OutboxID} (attempt {Attempt})",
                    record.OutboxID, record.DeliveryAttempts);
            }
        }

        await db.SaveChangesAsync(ct);
    }

    private static (string subject, string body) BuildEmail(WorkflowStepAssignedEvent evt, string action)
    {
        var step = action switch
        {
            "Stazeni"   => "Stažení dat",
            "Konturace" => "Zakreslení",
            "Planovani" => "Plánování",
            _           => action
        };

        var subject = $"RT-CareFlow: {step} přiřazeno — pacient {evt.RodneCislo}";
        var body =
            $"Dobrý den,\n\n" +
            $"byl/a jste přiřazen/a ke kroku \"{step}\" pro sérii {evt.CourseId} pacienta {evt.RodneCislo}.\n\n" +
            $"Přiřadil: {evt.UzivatelFullName} ({evt.UzivatelRole})\n" +
            $"Datum: {evt.DatumCas:dd.MM.yyyy HH:mm}\n\n" +
            $"RT-CareFlow";

        return (subject, body);
    }
}
