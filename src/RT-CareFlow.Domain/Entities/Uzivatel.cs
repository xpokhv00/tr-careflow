using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// A worker of the department who takes part in the workflow of a series: a doctor or a physicist.
/// </summary>
public class Uzivatel : AuditableEntity, ILegacyTracked
{
    /// <summary>Gets or sets the primary key.</summary>
    public int UzivatelID { get; set; }

    /// <summary>
    /// Gets or sets the identifier of the record in the legacy system, or <c>null</c> for records created here.
    /// The legacy system kept doctors and physicists in separate tables, so the value is unique only within one <see cref="Role"/>.
    /// </summary>
    public int? LegacyID { get; set; }

    /// <summary>Gets or sets the identifier of the worker in an external system, for example the login name.</summary>
    public string? ExternalID { get; set; }

    /// <summary>Gets or sets the surname.</summary>
    public string LastName { get; set; } = default!;

    /// <summary>Gets or sets the first name.</summary>
    public string FirstName { get; set; } = default!;

    /// <summary>Gets or sets the profession, which decides the workflow steps the worker can be assigned to.</summary>
    public UzivatelRole Role { get; set; }

    /// <summary>Gets or sets a value indicating whether the worker can be assigned to new work.</summary>
    public bool Aktivni { get; set; } = true;

    /// <summary>Gets or sets the e-mail address notifications are sent to; without it the worker gets none.</summary>
    public string? Email { get; set; }

    /// <summary>Gets the name as it is shown in lists: the surname followed by the first name.</summary>
    public string FullName => $"{LastName} {FirstName}";
}
