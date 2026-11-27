namespace RT_CareFlow.Domain.Entities;

public class OutboxZaznam
{
    public int OutboxID { get; set; }
    public string Action { get; set; } = default!;
    public int SerieID { get; set; }
    public int UzivatelID { get; set; }
    public DateTime DatumCas { get; set; }
    public string Payload { get; set; } = default!;
    public int DeliveryAttempts { get; set; }
    public DateTime? SentAt { get; set; }
    public bool Delivered { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public string? Error { get; set; }

    public Serie Serie { get; set; } = default!;
    public Uzivatel Uzivatel { get; set; } = default!;
}
