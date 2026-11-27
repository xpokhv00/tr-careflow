namespace RT_CareFlow.Domain.Entities;

public class Technika : AuditableEntity
{
    public int TechnikaID { get; set; }
    public string? ExternalID { get; set; }
    public string Name { get; set; } = default!;
    public string? Note { get; set; }
    public int? PlanningDays { get; set; }
    public bool Aktivni { get; set; } = true;
    public bool RequiresVerification { get; set; }
}
