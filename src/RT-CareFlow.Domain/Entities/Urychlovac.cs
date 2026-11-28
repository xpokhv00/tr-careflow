namespace RT_CareFlow.Domain.Entities;

/// <summary>Codebook item: an accelerator, the machine that delivers the treatment (for example "LU1").</summary>
public class Urychlovac : AuditableEntity, ILegacyTracked
{
    /// <summary>Gets or sets the primary key.</summary>
    public int UrychlovacID { get; set; }

    /// <inheritdoc />
    public int? LegacyID { get; set; }

    /// <summary>Gets or sets the identifier of the accelerator in an external system.</summary>
    public string? ExternalID { get; set; }

    /// <summary>Gets or sets the name of the accelerator.</summary>
    public string Name { get; set; } = default!;

    /// <summary>Gets or sets a free-text note.</summary>
    public string? Note { get; set; }

    /// <summary>Gets or sets a value indicating whether the accelerator is offered for new courses.</summary>
    public bool Aktivni { get; set; } = true;
}
