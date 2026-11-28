namespace RT_CareFlow.Application.LegacyMigration;

/// <summary>Helpers for the national birth number (rodné číslo) that identifies a patient.</summary>
public static class BirthNumber
{
    private const int RequiredLength = 10;

    /// <summary>Removes the separators people commonly type into a birth number.</summary>
    /// <param name="value">The raw value, for example <c>900101/1234</c>.</param>
    /// <returns>The value without slashes and white space; an empty string for <c>null</c>.</returns>
    public static string Normalize(string? value) =>
        value is null
            ? string.Empty
            : new string(value.Where(character => character != '/' && !char.IsWhiteSpace(character)).ToArray());

    /// <summary>Checks that a normalised birth number has the form this system stores.</summary>
    /// <param name="normalized">A value returned by <see cref="Normalize"/>.</param>
    /// <returns><c>true</c> when the value is exactly ten digits.</returns>
    public static bool IsValid(string normalized)
    {
        ArgumentNullException.ThrowIfNull(normalized);
        return normalized.Length == RequiredLength && normalized.All(char.IsAsciiDigit);
    }
}
