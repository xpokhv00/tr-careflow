using System.Data;
using JetDatabaseReader;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Application.LegacyMigration.Reading.Access;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Infrastructure.LegacyMigration;

/// <summary>
/// Reads the Microsoft Access database (<c>.accdb</c> or <c>.mdb</c>) of the legacy application.
/// The file is read with a managed reader, so neither Access nor its drivers have to be installed.
/// </summary>
/// <example>
/// <code>
/// var reader = new AccessLegacyDatasetReader();
/// var files = new[] { new LegacySourceFile("planovani.accdb", bytes) };
/// LegacyReadResult result = await reader.ReadAsync(files, CancellationToken.None);
/// </code>
/// </example>
public sealed class AccessLegacyDatasetReader : ILegacyDatasetReader
{
    private static readonly string[] s_extensions = [".accdb", ".mdb"];

    /// <inheritdoc />
    public LegacySourceFormat Format => LegacySourceFormat.AccessDatabase;

    /// <inheritdoc />
    public bool CanRead(IReadOnlyList<LegacySourceFile> files)
    {
        ArgumentNullException.ThrowIfNull(files);
        return files.Count == 1 && s_extensions.Contains(files[0].Extension, StringComparer.Ordinal);
    }

    /// <inheritdoc />
    public async Task<LegacyReadResult> ReadAsync(IReadOnlyList<LegacySourceFile> files, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(files);

        LegacySourceFile file = files[0];
        string path = Path.Combine(Path.GetTempPath(), $"rt-careflow-legacy-{Guid.NewGuid():N}{file.Extension}");
        await File.WriteAllBytesAsync(path, file.Content, cancellationToken);
        try
        {
            return AccessTableMapper.Map(ReadTables(path, file.FileName));
        }
        finally
        {
            File.Delete(path);
        }
    }

    private static Dictionary<string, IReadOnlyList<LegacyRecord>> ReadTables(string path, string fileName)
    {
        try
        {
            using AccessReader reader = AccessReader.Open(path);
            var available = new HashSet<string>(reader.ListTables(), StringComparer.OrdinalIgnoreCase);
            var tables = new Dictionary<string, IReadOnlyList<LegacyRecord>>(StringComparer.OrdinalIgnoreCase);
            foreach (string table in AccessTableMapper.RequiredTables.Where(available.Contains))
            {
                using DataTable data = reader.ReadTable(table);
                tables[table] = ToRecords(table, data);
            }

            return tables;
        }
        catch (Exception exception) when (exception is not LegacyDataException and not OperationCanceledException)
        {
            // The reader reports a damaged or foreign file with assorted exception types; all of them
            // mean the same thing to the operator.
            throw new LegacyDataException($"Soubor {fileName} nelze přečíst jako databázi Access: {exception.Message}", exception);
        }
    }

    private static List<LegacyRecord> ToRecords(string table, DataTable data) =>
        data.Rows
            .Cast<DataRow>()
            .Select(row => new LegacyRecord(
                table,
                data.Columns.Cast<DataColumn>().Select(column => KeyValuePair.Create(column.ColumnName, (object?)row[column]))))
            .ToList();
}
