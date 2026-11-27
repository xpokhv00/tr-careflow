namespace RT_CareFlow.Domain.Entities;

public class Urychlovac : AuditableEntity
{
    public int UrychlovacID { get; set; }
    public string? ExternalID { get; set; }
    public string Name { get; set; } = default!;
    public string? Note { get; set; }
    public bool Aktivni { get; set; } = true;
}
