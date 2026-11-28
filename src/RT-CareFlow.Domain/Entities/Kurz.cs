namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// A course: one realisation of the treatment plan inside a series (for example "C1.1", "C1.2").
/// It says where on the body, with which technique and on which accelerator the patient is irradiated.
/// </summary>
public class Kurz : AuditableEntity, ILegacyTracked
{
    /// <summary>Gets or sets the primary key.</summary>
    public int KurzID { get; set; }

    /// <inheritdoc />
    public int? LegacyID { get; set; }

    /// <summary>Gets or sets the identifier of the series the course belongs to.</summary>
    public int SerieID { get; set; }

    /// <summary>Gets or sets the name of the course, for example "C1.1".</summary>
    public string Name { get; set; } = default!;

    /// <summary>Gets or sets the identifier of the irradiated anatomical location.</summary>
    public int? LokalitaID { get; set; }

    /// <summary>Gets or sets the identifier of the irradiation technique.</summary>
    public int? TechnikaID { get; set; }

    /// <summary>Gets or sets the identifier of the accelerator the course is delivered on.</summary>
    public int? UrychlovacID { get; set; }

    /// <summary>Gets or sets a value indicating whether the plan of the course is finished.</summary>
    public bool Naplanovano { get; set; }

    /// <summary>Gets or sets a value indicating whether the plan of the course was verified.</summary>
    public bool Overeno { get; set; }

    /// <summary>
    /// Gets or sets a value indicating whether the course is in use.
    /// Deleting a course only clears this flag, so the course can be restored.
    /// </summary>
    public bool Aktivni { get; set; } = true;

    /// <summary>Gets or sets a free-text note.</summary>
    public string? Note { get; set; }

    /// <summary>Gets or sets the series the course belongs to.</summary>
    public Serie Serie { get; set; } = default!;

    /// <summary>Gets or sets the irradiated anatomical location.</summary>
    public Lokalita? Lokalita { get; set; }

    /// <summary>Gets or sets the irradiation technique.</summary>
    public Technika? Technika { get; set; }

    /// <summary>Gets or sets the accelerator the course is delivered on.</summary>
    public Urychlovac? Urychlovac { get; set; }
}
