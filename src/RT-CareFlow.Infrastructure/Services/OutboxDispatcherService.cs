using System.Globalization;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Services;

/// <summary>
/// Background service that delivers the queued workflow notifications (the outbox) by e-mail.
/// Every 30 seconds it sends the oldest waiting notifications to the assigned workers. A notification
/// that failed three times is not tried again, and one for a worker without an e-mail address is skipped.
/// </summary>
/// <example>
/// <code>
/// services.AddScoped&lt;IEmailSender, SmtpEmailSender&gt;();
/// services.AddHostedService&lt;OutboxDispatcherService&gt;();
/// </code>
/// </example>
public class OutboxDispatcherService : BackgroundService
{
    private const int MaxAttempts = 3;
    private const int BatchSize = 50;

    private static readonly TimeSpan s_interval = TimeSpan.FromSeconds(30);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<OutboxDispatcherService> _logger;

    /// <summary>Initializes a new instance of the <see cref="OutboxDispatcherService"/> class.</summary>
    /// <param name="scopeFactory">Creates the service scope of every delivery round.</param>
    /// <param name="logger">The logger.</param>
    public OutboxDispatcherService(IServiceScopeFactory scopeFactory, ILogger<OutboxDispatcherService> logger)
    {
        ArgumentNullException.ThrowIfNull(scopeFactory);
        ArgumentNullException.ThrowIfNull(logger);

        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    /// <inheritdoc />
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

            await Task.Delay(s_interval, stoppingToken);
        }
    }

    /// <summary>
    /// The message names the series, not the patient: e-mail is not a safe channel for a birth number.
    /// </summary>
    private static (string Subject, string Body) BuildEmail(WorkflowStepAssignedEvent evt, string action)
    {
        string step = action.ToLowerInvariant() switch
        {
            WorkflowStepAction.Download => "Stažení dat",
            WorkflowStepAction.Contouring => "Zakreslení",
            WorkflowStepAction.Planning => "Plánování",
            _ => action,
        };

        string subject = $"RT-CareFlow: {step} — série {evt.CourseId}";
        var body = new StringBuilder()
            .Append("Dobrý den,\n\n")
            .Append(CultureInfo.InvariantCulture, $"byl/a jste přiřazen/a ke kroku \"{step}\" série {evt.CourseId} (č. {evt.SerieID}).\n\n");
        if (!string.IsNullOrWhiteSpace(evt.UzivatelFullName))
        {
            body.Append(CultureInfo.InvariantCulture, $"Pracovník: {evt.UzivatelFullName} ({evt.UzivatelRole})\n");
        }

        body.Append(CultureInfo.InvariantCulture, $"Datum: {evt.DatumCas:dd.MM.yyyy HH:mm} UTC\n\n")
            .Append("Podrobnosti najdete v aplikaci RT-CareFlow.");

        return (subject, body.ToString());
    }

    private async Task DispatchPendingAsync(CancellationToken ct)
    {
        await using AsyncServiceScope scope = _scopeFactory.CreateAsyncScope();
        AppDbContext db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        IEmailSender emailSender = scope.ServiceProvider.GetRequiredService<IEmailSender>();

        List<OutboxZaznam> pending = await db.OutboxZaznamy
            .Include(o => o.Uzivatel)
            .Where(o => !o.Delivered && o.DeliveryAttempts < MaxAttempts)
            .OrderBy(o => o.DatumCas)
            .Take(BatchSize)
            .ToListAsync(ct);

        if (pending.Count == 0)
        {
            return;
        }

        _logger.LogDebug("OutboxDispatcher processing {Count} records", pending.Count);

        foreach (OutboxZaznam notification in pending)
        {
            string? email = notification.Uzivatel?.Email;
            if (string.IsNullOrWhiteSpace(email))
            {
                // Without an e-mail address the notification can never be sent; marking it as delivered stops the retries.
                notification.Delivered = true;
                notification.DeliveredAt = DateTime.UtcNow;
                notification.SentAt = DateTime.UtcNow;
                notification.Error = "No email address on user — skipped";
                continue;
            }

            try
            {
                WorkflowStepAssignedEvent? evt = JsonSerializer.Deserialize<WorkflowStepAssignedEvent>(notification.Payload);
                (string subject, string body) = BuildEmail(evt!, notification.Action);

                await emailSender.SendAsync(email, subject, body, ct);

                notification.SentAt = DateTime.UtcNow;
                notification.Delivered = true;
                notification.DeliveredAt = DateTime.UtcNow;
            }
            catch (Exception ex)
            {
                notification.DeliveryAttempts++;
                notification.Error = ex.Message;
                _logger.LogWarning(
                    ex,
                    "Failed to send outbox {OutboxID} (attempt {Attempt})",
                    notification.OutboxID,
                    notification.DeliveryAttempts);
            }
        }

        await db.SaveChangesAsync(ct);
    }
}
