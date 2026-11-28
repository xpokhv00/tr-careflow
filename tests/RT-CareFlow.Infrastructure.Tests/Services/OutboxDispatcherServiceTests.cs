using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Services;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Services;

[TestFixture]
public class OutboxDispatcherServiceTests
{
    private const string PhysicistEmail = "petr.fiala@nemocnice.example";
    private const string DoctorEmail = "eva.dvorakova@nemocnice.example";
    private const int MaxAttempts = 3;
    private const int BatchSize = 50;

    private static readonly TimeSpan s_hangGuard = TimeSpan.FromSeconds(30);
    private static readonly DateTime s_queuedAt = new(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc);

    private TestDatabase _database = null!;
    private Mock<IEmailSender> _emailSender = null!;
    private Serie _series = null!;
    private Uzivatel _physicist = null!;
    private Uzivatel _doctor = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _emailSender = new Mock<IEmailSender>();
        _series = TestData.Series(TestData.Patient(), "C1");
        _physicist = TestData.Physicist(email: PhysicistEmail);
        _doctor = TestData.Doctor(email: DoctorEmail);
        await _database.SeedAsync(_series, _physicist, _doctor);
    }

    [Test]
    public async Task ExecuteAsync_WaitingNotification_IsSentToTheAddressOfTheAssignedWorker()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(PhysicistEmail, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Once());
        _emailSender.VerifyNoOtherCalls();
    }

    [Test]
    public async Task ExecuteAsync_NotificationThatWasSent_IsMarkedDeliveredWithTheTime()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist));
        DateTime before = DateTime.UtcNow;

        await RunOneDeliveryRoundAsync();

        await using AppDbContext db = _database.CreateContext();
        OutboxZaznam notification = await db.OutboxZaznamy.SingleAsync();
        notification.Should().BeEquivalentTo(new { Delivered = true, DeliveryAttempts = 0, Error = (string?)null });
        notification.SentAt.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
        notification.DeliveredAt.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public async Task ExecuteAsync_AssignedWorkerHasNoEmailAddress_SkipsTheNotificationForGood(string? email)
    {
        Uzivatel withoutEmail = TestData.Physicist("Horák", "Tomáš", email);
        await _database.SeedAsync(withoutEmail);
        await _database.SeedAsync(TestData.Notification(_series, withoutEmail));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never());
        await using AppDbContext db = _database.CreateContext();
        (await db.OutboxZaznamy.SingleAsync()).Should().BeEquivalentTo(new
        {
            Delivered = true,
            DeliveryAttempts = 0,
            Error = "No email address on user — skipped",
        });
    }

    [Test]
    public async Task ExecuteAsync_SendingFails_CountsTheAttemptAndKeepsTheNotificationWaiting()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist));
        _emailSender
            .Setup(sender => sender.SendAsync(PhysicistEmail, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("SMTP server is not reachable"));

        await RunOneDeliveryRoundAsync();

        await using AppDbContext db = _database.CreateContext();
        (await db.OutboxZaznamy.SingleAsync()).Should().BeEquivalentTo(new
        {
            Delivered = false,
            DeliveryAttempts = 1,
            Error = "SMTP server is not reachable",
            SentAt = (DateTime?)null,
            DeliveredAt = (DateTime?)null,
        });
    }

    [Test]
    public async Task ExecuteAsync_OneNotificationFails_StillSendsTheOthers()
    {
        await _database.SeedAsync(
            TestData.Notification(_series, _physicist, "planovani", s_queuedAt),
            TestData.Notification(_series, _doctor, "konturace", s_queuedAt.AddMinutes(1)));
        _emailSender
            .Setup(sender => sender.SendAsync(PhysicistEmail, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("Mailbox is full"));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(DoctorEmail, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Once());
        await using AppDbContext db = _database.CreateContext();
        List<OutboxZaznam> notifications = await db.OutboxZaznamy.OrderBy(notification => notification.DatumCas).ToListAsync();
        notifications.Select(notification => (notification.Action, notification.Delivered)).Should().Equal(("planovani", false), ("konturace", true));
    }

    [Test]
    public async Task ExecuteAsync_NotificationBelowTheAttemptLimit_IsTriedAgain()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist, failedAttempts: MaxAttempts - 1));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(PhysicistEmail, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task ExecuteAsync_NotificationThatReachedTheAttemptLimit_IsNotTriedAgain()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist, failedAttempts: MaxAttempts));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never());
        await using AppDbContext db = _database.CreateContext();
        (await db.OutboxZaznamy.SingleAsync()).Should().BeEquivalentTo(new { Delivered = false, DeliveryAttempts = MaxAttempts });
    }

    [Test]
    public async Task ExecuteAsync_NotificationAlreadyDelivered_IsNotSentAgain()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist, isDelivered: true));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Never());
    }

    [Test]
    public async Task ExecuteAsync_MoreWaitingNotificationsThanOneRoundTakes_SendsTheOldestAndLeavesTheNewest()
    {
        object[] notifications = Enumerable.Range(0, BatchSize + 1)
            .Select(minute => (object)TestData.Notification(_series, _physicist, queuedAt: s_queuedAt.AddMinutes(minute)))
            .ToArray();
        await _database.SeedAsync(notifications);

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(PhysicistEmail, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Exactly(BatchSize));
        await using AppDbContext db = _database.CreateContext();
        OutboxZaznam stillWaiting = await db.OutboxZaznamy.SingleAsync(notification => !notification.Delivered);
        stillWaiting.DatumCas.Should().Be(s_queuedAt.AddMinutes(BatchSize));
    }

    [TestCase("stazeni", "Stažení dat")]
    [TestCase("konturace", "Zakreslení")]
    [TestCase("Konturace", "Zakreslení")]
    [TestCase("planovani", "Plánování")]
    [TestCase("Planovani", "Plánování")]
    public async Task ExecuteAsync_WaitingNotification_NamesTheStepAndTheSeriesInTheSubject(string step, string expectedLabel)
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist, step));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(PhysicistEmail, $"RT-CareFlow: {expectedLabel} — série C1", It.IsAny<string>(), It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task ExecuteAsync_WaitingNotification_BodyNamesTheWorkerTheSeriesAndTheTime()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist, queuedAt: s_queuedAt));

        await RunOneDeliveryRoundAsync();

        string expectedBody =
            "Dobrý den,\n\n"
            + $"byl/a jste přiřazen/a ke kroku \"Plánování\" série C1 (č. {_series.SerieID}).\n\n"
            + $"Pracovník: {_physicist.FullName} (Fyzik)\n"
            + "Datum: 27.11.2026 10:05 UTC\n\n"
            + "Podrobnosti najdete v aplikaci RT-CareFlow.";
        _emailSender.Verify(
            sender => sender.SendAsync(PhysicistEmail, It.IsAny<string>(), expectedBody, It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task ExecuteAsync_WaitingNotification_KeepsTheBirthNumberOutOfTheEmail()
    {
        await _database.SeedAsync(TestData.Notification(_series, _physicist));

        await RunOneDeliveryRoundAsync();

        _emailSender.Verify(
            sender => sender.SendAsync(
                PhysicistEmail,
                It.Is<string>(subject => !subject.Contains(_series.Pacient.RodneCislo)),
                It.Is<string>(body => !body.Contains(_series.Pacient.RodneCislo)),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public void Constructor_NoScopeFactory_Throws()
    {
        Action create = () => _ = new OutboxDispatcherService(null!, NullLogger<OutboxDispatcherService>.Instance);

        create.Should().Throw<ArgumentNullException>();
    }

    /// <summary>
    /// Starts the service, waits until it has released the service scope of its first delivery round and stops it
    /// while it waits for the next round. Nothing sleeps: the end of the round is signalled by the scope itself.
    /// </summary>
    private async Task RunOneDeliveryRoundAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        var roundFinished = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var services = new Mock<IServiceProvider>();
        services.Setup(provider => provider.GetService(typeof(AppDbContext))).Returns(db);
        services.Setup(provider => provider.GetService(typeof(IEmailSender))).Returns(_emailSender.Object);
        var scope = new Mock<IServiceScope>();
        scope.SetupGet(serviceScope => serviceScope.ServiceProvider).Returns(services.Object);
        scope.Setup(serviceScope => serviceScope.Dispose()).Callback(() => roundFinished.TrySetResult());
        var scopeFactory = new Mock<IServiceScopeFactory>();
        scopeFactory.Setup(factory => factory.CreateScope()).Returns(scope.Object);
        using var service = new OutboxDispatcherService(scopeFactory.Object, NullLogger<OutboxDispatcherService>.Instance);

        await service.StartAsync(CancellationToken.None);
        await roundFinished.Task.WaitAsync(s_hangGuard);
        await service.StopAsync(CancellationToken.None);
    }
}
