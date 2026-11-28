namespace RT_CareFlow.Domain.Entities;

/// <summary>A patient of the radiotherapy department, identified by the national birth number.</summary>
public class Pacient : AuditableEntity, ILegacyTracked
{
    /// <summary>Gets or sets the primary key.</summary>
    public int PacientID { get; set; }

    /// <inheritdoc />
    public int? LegacyID { get; set; }

    /// <summary>Gets or sets the national birth number: 10 digits without the slash. It is unique among patients.</summary>
    public string RodneCislo { get; set; } = default!;

    /// <summary>Gets or sets the surname.</summary>
    public string LastName { get; set; } = default!;

    /// <summary>Gets or sets the first name.</summary>
    public string FirstName { get; set; } = default!;

    /// <summary>Gets the name as it is shown in lists: the surname followed by the first name.</summary>
    public string FullName => $"{LastName} {FirstName}";

    /// <summary>Gets or sets the treatment series of the patient.</summary>
    public ICollection<Serie> Serie { get; set; } = [];
}
