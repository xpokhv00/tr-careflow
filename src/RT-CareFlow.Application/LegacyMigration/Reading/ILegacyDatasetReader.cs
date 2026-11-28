using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reporting;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.LegacyMigration.Reading;

/// <summary>Reads legacy data of one particular format into the common <see cref="LegacyDataset"/>.</summary>
public interface ILegacyDatasetReader
{
    /// <summary>Gets the format this reader understands.</summary>
    LegacySourceFormat Format { get; }

    /// <summary>Decides whether the given files are in the format of this reader.</summary>
    /// <param name="files">The files to inspect.</param>
    /// <returns><c>true</c> when <see cref="ReadAsync"/> can process the files.</returns>
    bool CanRead(IReadOnlyList<LegacySourceFile> files);

    /// <summary>Reads the files into a dataset.</summary>
    /// <param name="files">The files to read.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>The dataset together with the problems found while reading.</returns>
    /// <exception cref="LegacyDataException">Thrown when the files cannot be read at all.</exception>
    Task<LegacyReadResult> ReadAsync(IReadOnlyList<LegacySourceFile> files, CancellationToken cancellationToken);
}

/// <summary>Outcome of reading legacy files.</summary>
/// <param name="Dataset">The legacy data.</param>
/// <param name="Issues">Problems found while reading.</param>
public sealed record LegacyReadResult(LegacyDataset Dataset, IReadOnlyList<LegacyMigrationIssue> Issues);
