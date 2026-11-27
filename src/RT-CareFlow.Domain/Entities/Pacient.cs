namespace RT_CareFlow.Domain.Entities;

public class Pacient : AuditableEntity
{
    public int PacientID { get; set; }
    public string RodneCislo { get; set; } = default!;
    public string LastName { get; set; } = default!;
    public string FirstName { get; set; } = default!;

    public string FullName => $"{LastName} {FirstName}";

    public ICollection<Serie> Serie { get; set; } = new List<Serie>();
}
