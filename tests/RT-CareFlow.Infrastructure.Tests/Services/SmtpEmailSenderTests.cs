using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using RT_CareFlow.Infrastructure.Services;

namespace RT_CareFlow.Infrastructure.Tests.Services;

[TestFixture]
public class SmtpEmailSenderTests
{
    private const string Recipient = "petr.fiala@nemocnice.example";
    private const string Subject = "RT-CareFlow: Plánování přiřazeno";
    private const string Body = "Dobrý den, byl/a jste přiřazen/a ke kroku Plánování.";

    [Test]
    public async Task SendAsync_MailServerNotConfigured_ThrowsBeforeSendingAnything()
    {
        SmtpEmailSender sender = Sender(new() { ["Smtp:From"] = "rt-careflow@nemocnice.example" });

        Func<Task> send = () => sender.SendAsync(Recipient, Subject, Body);

        await send.Should().ThrowAsync<InvalidOperationException>().WithMessage("Smtp:Host not configured");
    }

    [Test]
    public async Task SendAsync_SenderAddressNotConfigured_ThrowsBeforeSendingAnything()
    {
        SmtpEmailSender sender = Sender(new() { ["Smtp:Host"] = "smtp.nemocnice.example" });

        Func<Task> send = () => sender.SendAsync(Recipient, Subject, Body);

        await send.Should().ThrowAsync<InvalidOperationException>().WithMessage("Smtp:From not configured");
    }

    [Test]
    public void Constructor_NoConfiguration_Throws()
    {
        Action create = () => _ = new SmtpEmailSender(null!, NullLogger<SmtpEmailSender>.Instance);

        create.Should().Throw<ArgumentNullException>();
    }

    private static SmtpEmailSender Sender(Dictionary<string, string?> settings)
    {
        IConfiguration configuration = new ConfigurationBuilder().AddInMemoryCollection(settings).Build();
        return new SmtpEmailSender(configuration, NullLogger<SmtpEmailSender>.Instance);
    }
}
