namespace RT_CareFlow.Domain.Entities;

public class Kurz : AuditableEntity
{
    public int KurzID { get; set; }
    public int SerieID { get; set; }
    public string Name { get; set; } = default!;

    public int? LokalitaID { get; set; }
    public int? TechnikaID { get; set; }
    public int? UrychlovacID { get; set; }

    public bool Naplanovano { get; set; }
    public bool Overeno { get; set; }
    public bool Aktivni { get; set; } = true;
    public string? Note { get; set; }

    public Serie Serie { get; set; } = default!;
    public Lokalita? Lokalita { get; set; }
    public Technika? Technika { get; set; }
    public Urychlovac? Urychlovac { get; set; }
}
