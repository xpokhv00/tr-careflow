using System.Globalization;
using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Services;

/// <summary>
/// Sends e-mail through the SMTP server from the configuration section <c>Smtp</c>
/// (<c>Host</c>, <c>Port</c>, <c>From</c>, <c>User</c>, <c>Password</c>, <c>EnableSsl</c>).
/// </summary>
/// <example>
/// <code>
/// IEmailSender sender = new SmtpEmailSender(configuration, logger);
/// await sender.SendAsync("fyzik@example.com", "RT-CareFlow", "Dobrý den, …", cancellationToken);
/// </code>
/// </example>
public class SmtpEmailSender : IEmailSender
{
    private readonly IConfiguration _config;
    private readonly ILogger<SmtpEmailSender> _logger;

    /// <summary>Initializes a new instance of the <see cref="SmtpEmailSender"/> class.</summary>
    /// <param name="config">The application configuration with the section <c>Smtp</c>.</param>
    /// <param name="logger">The logger.</param>
    public SmtpEmailSender(IConfiguration config, ILogger<SmtpEmailSender> logger)
    {
        ArgumentNullException.ThrowIfNull(config);
        ArgumentNullException.ThrowIfNull(logger);

        _config = config;
        _logger = logger;
    }

    /// <inheritdoc />
    /// <exception cref="InvalidOperationException">Thrown when <c>Smtp:Host</c> or <c>Smtp:From</c> is not configured.</exception>
    public async Task SendAsync(string to, string subject, string body, CancellationToken ct = default)
    {
        IConfigurationSection section = _config.GetSection("Smtp");
        string host = section["Host"] ?? throw new InvalidOperationException("Smtp:Host not configured");
        int port = int.Parse(section["Port"] ?? "587", CultureInfo.InvariantCulture);
        string from = section["From"] ?? throw new InvalidOperationException("Smtp:From not configured");
        string? user = section["User"];
        string? password = section["Password"];
        bool enableSsl = bool.Parse(section["EnableSsl"] ?? "true");

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = enableSsl,
            Credentials = !string.IsNullOrEmpty(user)
                ? new NetworkCredential(user, password)
                : null,
            DeliveryMethod = SmtpDeliveryMethod.Network,
        };

        using var message = new MailMessage(from, to, subject, body) { IsBodyHtml = false };
        await client.SendMailAsync(message, ct);
        _logger.LogInformation("Email sent to {To}: {Subject}", to, subject);
    }
}
