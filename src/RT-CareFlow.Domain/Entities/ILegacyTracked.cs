namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// Marks an entity that can originate from the legacy system and remembers its identifier there.
/// The identifier makes repeated migrations idempotent: a legacy record is always matched to the same entity.
/// </summary>
public interface ILegacyTracked
{
    /// <summary>Gets or sets the identifier of the record in the legacy system, or <c>null</c> for records created here.</summary>
    int? LegacyID { get; set; }
}
