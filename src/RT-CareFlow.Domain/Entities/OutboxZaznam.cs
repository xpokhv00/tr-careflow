namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// A notification waiting to be delivered (transactional outbox).
/// A row is written when a worker is assigned to a workflow step of a series; a background service
/// delivers it later and records the outcome here.
/// </summary>
public class OutboxZaznam
{
    /// <summary>Gets or sets the primary key.</summary>
    public int OutboxID { get; set; }

    /// <summary>Gets or sets the workflow step the worker was assigned to, for example "stazeni", "konturace" or "planovani".</summary>
    public string Action { get; set; } = default!;

    /// <summary>Gets or sets the identifier of the series the assignment belongs to.</summary>
    public int SerieID { get; set; }

    /// <summary>Gets or sets the identifier of the assigned worker, who receives the notification.</summary>
    public int UzivatelID { get; set; }

    /// <summary>Gets or sets the UTC timestamp when the notification was queued.</summary>
    public DateTime DatumCas { get; set; }

    /// <summary>Gets or sets the event that caused the notification, serialised as JSON.</summary>
    public string Payload { get; set; } = default!;

    /// <summary>Gets or sets the number of failed delivery attempts.</summary>
    public int DeliveryAttempts { get; set; }

    /// <summary>Gets or sets the UTC timestamp when the notification was sent.</summary>
    public DateTime? SentAt { get; set; }

    /// <summary>Gets or sets a value indicating whether the notification needs no further delivery attempt.</summary>
    public bool Delivered { get; set; }

    /// <summary>Gets or sets the UTC timestamp when the delivery was completed.</summary>
    public DateTime? DeliveredAt { get; set; }

    /// <summary>Gets or sets the reason of the last failed attempt, or why the notification was skipped.</summary>
    public string? Error { get; set; }

    /// <summary>Gets or sets the series the assignment belongs to.</summary>
    public Serie Serie { get; set; } = default!;

    /// <summary>Gets or sets the assigned worker.</summary>
    public Uzivatel Uzivatel { get; set; } = default!;
}
