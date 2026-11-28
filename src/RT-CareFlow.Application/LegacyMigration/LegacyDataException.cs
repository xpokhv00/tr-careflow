namespace RT_CareFlow.Application.LegacyMigration;

/// <summary>
/// Thrown when legacy data cannot be read at all, for example an unsupported or damaged file.
/// The message is shown to the operator.
/// </summary>
public sealed class LegacyDataException : Exception
{
    /// <summary>Initializes a new instance of the <see cref="LegacyDataException"/> class.</summary>
    /// <param name="message">Explanation for the operator.</param>
    public LegacyDataException(string message)
        : base(message)
    {
    }

    /// <summary>Initializes a new instance of the <see cref="LegacyDataException"/> class.</summary>
    /// <param name="message">Explanation for the operator.</param>
    /// <param name="innerException">The underlying failure.</param>
    public LegacyDataException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
