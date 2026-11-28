namespace RT_CareFlow.Domain.Interfaces;

/// <summary>Sends e-mail messages.</summary>
/// <example>
/// <code>
/// await emailSender.SendAsync("fyzik@example.com", "RT-CareFlow: Plánování přiřazeno", body, cancellationToken);
/// </code>
/// </example>
public interface IEmailSender
{
    /// <summary>Sends one plain-text message.</summary>
    /// <param name="to">The address of the recipient.</param>
    /// <param name="subject">The subject of the message.</param>
    /// <param name="body">The plain-text body of the message.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the mail server has accepted the message.</returns>
    Task SendAsync(string to, string subject, string body, CancellationToken ct = default);
}
