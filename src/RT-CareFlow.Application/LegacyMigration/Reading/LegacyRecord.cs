using System.Globalization;

namespace RT_CareFlow.Application.LegacyMigration.Reading;

/// <summary>
/// One row of a legacy table with typed, tolerant access to its values.
/// Values may arrive as native types (Access) or as SQL literals (scripts), so every getter converts.
/// </summary>
public sealed class LegacyRecord
{
    private static readonly string[] s_dateTimeFormats =
    [
        "yyyy-MM-dd HH:mm:ss",
        "yyyy-MM-dd HH:mm:ss.FFFFFFF",
        "yyyy-MM-ddTHH:mm:ss",
        "yyyy-MM-ddTHH:mm:ss.FFFFFFF",
        "yyyy-MM-dd HH:mm",
        "yyyy-MM-dd",
        "yyyyMMdd",
    ];

    private readonly Dictionary<string, object?> _values;

    /// <summary>Initializes a new instance of the <see cref="LegacyRecord"/> class.</summary>
    /// <param name="table">Name of the legacy table the row comes from.</param>
    /// <param name="values">Column values keyed by column name.</param>
    public LegacyRecord(string table, IEnumerable<KeyValuePair<string, object?>> values)
    {
        ArgumentNullException.ThrowIfNull(table);
        ArgumentNullException.ThrowIfNull(values);

        Table = table;
        _values = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase);
        foreach (KeyValuePair<string, object?> pair in values)
        {
            _values[pair.Key] = pair.Value is DBNull ? null : pair.Value;
        }
    }

    /// <summary>Gets the name of the legacy table the row comes from.</summary>
    public string Table { get; }

    /// <summary>Reads a whole number.</summary>
    /// <param name="column">Column name.</param>
    /// <returns>The number, or <c>null</c> when the column is missing or empty.</returns>
    /// <exception cref="FormatException">Thrown when the value is not a whole number.</exception>
    public int? GetInt(string column) => Find(column) switch
    {
        null => null,
        int number => number,
        long number => checked((int)number),
        short number => number,
        byte number => number,
        decimal number when decimal.Truncate(number) == number => checked((int)number),
        double number when Math.Truncate(number) == number => checked((int)number),
        string text when text.Trim().Length == 0 => null,
        string text when int.TryParse(text.Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out int parsed) => parsed,
        object other => throw Invalid(column, other, "celé číslo"),
    };

    /// <summary>Reads a text and trims it.</summary>
    /// <param name="column">Column name.</param>
    /// <returns>The trimmed text, or <c>null</c> when the column is missing, empty or blank.</returns>
    public string? GetText(string column)
    {
        string? text = Find(column) switch
        {
            null => null,
            string value => value,
            IFormattable value => value.ToString(null, CultureInfo.InvariantCulture),
            object value => value.ToString(),
        };

        text = text?.Trim();
        return string.IsNullOrEmpty(text) ? null : text;
    }

    /// <summary>Reads a yes/no value.</summary>
    /// <param name="column">Column name.</param>
    /// <param name="fallback">Value used when the column is missing or empty.</param>
    /// <returns>The flag.</returns>
    /// <exception cref="FormatException">Thrown when the value is not a yes/no value.</exception>
    public bool GetFlag(string column, bool fallback) => Find(column) switch
    {
        null => fallback,
        bool flag => flag,
        int number => number != 0,
        long number => number != 0,
        short number => number != 0,
        byte number => number != 0,
        decimal number => number != 0,
        string text when text.Trim().Length == 0 => fallback,
        string text when bool.TryParse(text.Trim(), out bool parsed) => parsed,
        string text when text.Trim() is "0" or "1" => text.Trim() == "1",
        object other => throw Invalid(column, other, "ano/ne"),
    };

    /// <summary>Reads a point in time.</summary>
    /// <param name="column">Column name.</param>
    /// <returns>
    /// The local time as stored in the legacy system; <c>null</c> when the column is missing, empty
    /// or computed by the database at insert time (for example <c>SYSDATETIME()</c>).
    /// </returns>
    /// <exception cref="FormatException">Thrown when the value is not a date and time.</exception>
    public DateTime? GetDateTime(string column) => Find(column) switch
    {
        null => null,
        SqlComputedValue => null,
        DateTime value => value,
        string text when text.Trim().Length == 0 => null,
        string text when DateTime.TryParseExact(
            text.Trim(), s_dateTimeFormats, CultureInfo.InvariantCulture, DateTimeStyles.None, out DateTime parsed) => parsed,
        object other => throw Invalid(column, other, "datum a čas"),
    };

    /// <summary>Reads a calendar date.</summary>
    /// <param name="column">Column name.</param>
    /// <returns>The date, or <c>null</c> when the column is missing or empty.</returns>
    /// <exception cref="FormatException">Thrown when the value is not a date.</exception>
    public DateOnly? GetDate(string column) =>
        GetDateTime(column) is DateTime value ? DateOnly.FromDateTime(value) : null;

    private object? Find(string column) => _values.GetValueOrDefault(column);

    private FormatException Invalid(string column, object value, string expected) =>
        new($"Sloupec {Table}.{column} obsahuje hodnotu '{value}', očekáváno: {expected}.");
}

/// <summary>
/// A value the legacy database would compute at insert time, such as <c>SYSDATETIME()</c> or <c>DEFAULT</c>.
/// Its real value is unknown to the migration.
/// </summary>
/// <param name="Expression">Name of the function or keyword.</param>
public sealed record SqlComputedValue(string Expression);
