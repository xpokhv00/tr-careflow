namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// An API key of an external system that is allowed to call the public API.
/// Only the SHA-256 hash of the key is stored, never the key itself.
/// </summary>
public class ApiKlic
{
    /// <summary>Gets or sets the primary key.</summary>
    public int ApiKlicID { get; set; }

    /// <summary>
    /// Gets or sets the name of the external system that owns the key (for example "ARIA").
    /// It is written to the import log as the source of the received data.
    /// </summary>
    public string Name { get; set; } = default!;

    /// <summary>Gets or sets the SHA-256 hash of the key as 64 lower-case hexadecimal characters.</summary>
    public string KeyHash { get; set; } = default!;

    /// <summary>Gets or sets a value indicating whether the key is accepted; a deactivated key is rejected.</summary>
    public bool Aktivni { get; set; } = true;

    /// <summary>Gets or sets the timestamp when the key was issued.</summary>
    public DateTime VytvorenoDatumCas { get; set; }
}
