using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Services;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Services;

[TestFixture]
public class WorkflowNotificationServiceTests
{
    private static readonly DateTime s_plannedAt = new(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc);

    private TestDatabase _database = null!;
    private Serie _series = null!;
    private Uzivatel _physicist = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _series = TestData.Series(TestData.Patient(), "C1");
        _physicist = TestData.Physicist();
        await _database.SeedAsync(_series, _physicist);
    }

    [Test]
    public async Task EnqueueAsync_Assignment_IsStoredAsNotificationWaitingForDelivery()
    {
        DateTime before = DateTime.UtcNow;

        await EnqueueAsync(PlanningAssigned());

        await using AppDbContext db = _database.CreateContext();
        OutboxZaznam notification = await db.OutboxZaznamy.SingleAsync();
        notification.Should().BeEquivalentTo(new
        {
            Action = "planovani",
            _series.SerieID,
            _physicist.UzivatelID,
            DeliveryAttempts = 0,
            Delivered = false,
            SentAt = (DateTime?)null,
            DeliveredAt = (DateTime?)null,
            Error = (string?)null,
        });
        notification.DatumCas.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
    }

    [Test]
    public async Task EnqueueAsync_Assignment_KeepsTheWholeEventAsPayload()
    {
        WorkflowStepAssignedEvent assigned = PlanningAssigned();

        await EnqueueAsync(assigned);

        await using AppDbContext db = _database.CreateContext();
        string payload = (await db.OutboxZaznamy.SingleAsync()).Payload;
        JsonSerializer.Deserialize<WorkflowStepAssignedEvent>(payload).Should().Be(assigned);
    }

    [Test]
    public async Task EnqueueAsync_TwoAssignments_StoresOneNotificationForEach()
    {
        await EnqueueAsync(PlanningAssigned());
        await EnqueueAsync(PlanningAssigned() with { Action = "stazeni" });

        await using AppDbContext db = _database.CreateContext();
        List<string> steps = await db.OutboxZaznamy.OrderBy(notification => notification.OutboxID).Select(notification => notification.Action).ToListAsync();
        steps.Should().Equal("planovani", "stazeni");
    }

    [Test]
    public void Constructor_NoDatabase_Throws()
    {
        Action create = () => _ = new WorkflowNotificationService(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private async Task EnqueueAsync(WorkflowStepAssignedEvent assigned)
    {
        await using AppDbContext db = _database.CreateContext();
        await new WorkflowNotificationService(db).EnqueueAsync(assigned);
    }

    private WorkflowStepAssignedEvent PlanningAssigned() => new(
        "planovani", _series.SerieID, TestData.BirthNumber, "C1", _physicist.UzivatelID, "Fiala Petr", "Fyzik", s_plannedAt);
}
