namespace RT_CareFlow.Domain.Entities;

public class Serie : AuditableEntity
{
    public int SerieID { get; set; }
    public int PacientID { get; set; }
    public string Name { get; set; } = default!;

    public DateOnly? CtSimDatum { get; set; }

    public int? StazeniUzivatelID { get; set; }
    public DateTime? StazenoDatumCas { get; set; }

    public int? KonturaceUzivatelID { get; set; }
    public DateTime? KonturaceDatumCas { get; set; }

    public DateOnly? ZahajeniDatum { get; set; }
    public int? ZahajeniUzivatelID { get; set; }
    public DateTime? ZahajeniDatumCas { get; set; }
    public DateOnly? ZakresleniDatum { get; set; }

    public int? PlanovaniUzivatelID { get; set; }
    public DateTime? PlanovaniDatumCas { get; set; }

    public bool Archivovano { get; set; }
    public bool Odstraneno { get; set; }
    public string? Note { get; set; }

    public Pacient Pacient { get; set; } = default!;
    public Uzivatel? StazeniUzivatel { get; set; }
    public Uzivatel? KonturaceUzivatel { get; set; }
    public Uzivatel? PlanovaniUzivatel { get; set; }
    public Uzivatel? ZahajeniUzivatel { get; set; }
    public ICollection<Kurz> Kurzy { get; set; } = new List<Kurz>();

    public DateOnly? EffectiveZakresleniDatum =>
        ZakresleniDatum ?? (KonturaceDatumCas is { } legacyDate ? DateOnly.FromDateTime(legacyDate) : null);

    public DateOnly? OVS => ZahajeniDatum.HasValue ? PreviousWorkingDay(ZahajeniDatum.Value) : null;

    private static DateOnly PreviousWorkingDay(DateOnly d)
    {
        var prev = d.AddDays(-1);
        while (prev.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday)
            prev = prev.AddDays(-1);
        return prev;
    }
}
