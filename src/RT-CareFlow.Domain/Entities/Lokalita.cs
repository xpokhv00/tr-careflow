namespace RT_CareFlow.Domain.Entities;

/// <summary>Codebook item: an anatomical location that can be irradiated.</summary>
public class Lokalita : AuditableEntity, ILegacyTracked
{
    /// <summary>Gets or sets the primary key.</summary>
    public int LokalitaID { get; set; }

    /// <inheritdoc />
    public int? LegacyID { get; set; }

    /// <summary>Gets or sets the identifier of the location in an external system.</summary>
    public string? ExternalID { get; set; }

    /// <summary>Gets or sets the name of the location.</summary>
    public string Name { get; set; } = default!;

    /// <summary>Gets or sets a free-text note.</summary>
    public string? Note { get; set; }

    /// <summary>Gets or sets a value indicating whether the location is offered for new courses.</summary>
    public bool Aktivni { get; set; } = true;
}
