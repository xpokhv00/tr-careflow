using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Domain.Entities;

public class Uzivatel : AuditableEntity
{
    public int UzivatelID { get; set; }
    public string? ExternalID { get; set; }
    public string LastName { get; set; } = default!;
    public string FirstName { get; set; } = default!;
    public UzivatelRole Role { get; set; }
    public bool Aktivni { get; set; } = true;
    public string? Email { get; set; }

    public string FullName => $"{LastName} {FirstName}";
}
