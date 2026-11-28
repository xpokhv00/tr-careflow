namespace RT_CareFlow.Domain.Entities;

/// <summary>Codebook item: an irradiation technique.</summary>
public class Technika : AuditableEntity, ILegacyTracked
{
    /// <summary>Gets or sets the primary key.</summary>
    public int TechnikaID { get; set; }

    /// <inheritdoc />
    public int? LegacyID { get; set; }

    /// <summary>Gets or sets the identifier of the technique in an external system.</summary>
    public string? ExternalID { get; set; }

    /// <summary>Gets or sets the name of the technique.</summary>
    public string Name { get; set; } = default!;

    /// <summary>Gets or sets a free-text note.</summary>
    public string? Note { get; set; }

    /// <summary>Gets or sets the number of days that planning with this technique usually takes.</summary>
    public int? PlanningDays { get; set; }

    /// <summary>Gets or sets a value indicating whether the technique is offered for new courses.</summary>
    public bool Aktivni { get; set; } = true;

    /// <summary>Gets or sets a value indicating whether a plan made with this technique has to be verified.</summary>
    public bool RequiresVerification { get; set; }
}
