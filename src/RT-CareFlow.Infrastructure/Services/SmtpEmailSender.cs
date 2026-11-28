using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Services;

public class SmtpEmailSender : IEmailSender
{
    private readonly IConfiguration _config;
    private readonly ILogger<SmtpEmailSender> _logger;

    public SmtpEmailSender(IConfiguration config, ILogger<SmtpEmailSender> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task SendAsync(string to, string subject, string body, CancellationToken ct = default)
    {
        var section = _config.GetSection("Smtp");
        var host = section["Host"] ?? throw new InvalidOperationException("Smtp:Host not configured");
        var port = int.Parse(section["Port"] ?? "587");
        var from = section["From"] ?? throw new InvalidOperationException("Smtp:From not configured");
        var user = section["User"];
        var password = section["Password"];
        var enableSsl = bool.Parse(section["EnableSsl"] ?? "true");

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = enableSsl,
            Credentials = !string.IsNullOrEmpty(user)
                ? new NetworkCredential(user, password)
                : null,
            DeliveryMethod = SmtpDeliveryMethod.Network
        };

        var msg = new MailMessage(from, to, subject, body) { IsBodyHtml = false };
        await client.SendMailAsync(msg, ct);
        _logger.LogInformation("Email sent to {To}: {Subject}", to, subject);
    }
}
