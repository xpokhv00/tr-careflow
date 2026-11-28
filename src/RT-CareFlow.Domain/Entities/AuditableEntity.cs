namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// Base class for entities that record who created and last modified them, and when.
/// </summary>
public abstract class AuditableEntity
{
    /// <summary>Gets the name of the user or process that created the entity.</summary>
    public string VytvorenoKym { get; private set; } = default!;

    /// <summary>Gets the UTC timestamp of the entity creation.</summary>
    public DateTime VytvorenoDatumCas { get; private set; }

    /// <summary>Gets the name of the user or process that last modified the entity.</summary>
    public string? ZmenenoKym { get; private set; }

    /// <summary>Gets the UTC timestamp of the last modification.</summary>
    public DateTime? ZmenenoDatumCas { get; private set; }

    /// <summary>Gets a value indicating whether the creation audit stamp has already been set.</summary>
    public bool HasCreationStamp => !string.IsNullOrEmpty(VytvorenoKym);

    /// <summary>Stamps the entity as created now by the given actor.</summary>
    /// <param name="kym">The name of the creating user or process.</param>
    public void SetCreated(string kym) => SetCreated(kym, DateTime.UtcNow);

    /// <summary>
    /// Stamps the entity as created by the given actor at an explicit time.
    /// Used when the creation time is known from another system, for example a migrated record.
    /// </summary>
    /// <param name="kym">The name of the creating user or process.</param>
    /// <param name="createdAtUtc">The UTC timestamp of the original creation.</param>
    public void SetCreated(string kym, DateTime createdAtUtc)
    {
        VytvorenoKym = kym;
        VytvorenoDatumCas = createdAtUtc;
    }

    /// <summary>Stamps the entity as modified now by the given actor.</summary>
    /// <param name="kym">The name of the modifying user or process.</param>
    public void SetModified(string kym)
    {
        ZmenenoKym = kym;
        ZmenenoDatumCas = DateTime.UtcNow;
    }
}
