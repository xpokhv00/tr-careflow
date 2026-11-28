namespace RT_CareFlow.Application.LegacyMigration.Model;

/// <summary>A file exported from, or belonging to, the legacy system.</summary>
/// <param name="FileName">Original file name including the extension.</param>
/// <param name="Content">Raw file content.</param>
public sealed record LegacySourceFile(string FileName, byte[] Content)
{
    /// <summary>Gets the lower-case file extension including the leading dot.</summary>
    public string Extension => Path.GetExtension(FileName).ToLowerInvariant();
}
