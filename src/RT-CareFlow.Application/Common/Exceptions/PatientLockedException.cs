namespace RT_CareFlow.Application.Common.Exceptions;

/// <summary>
/// Thrown when a patient cannot be changed because of the edit lock: somebody else is editing the
/// patient, or the lock of the caller is no longer valid.
/// The API turns it into a <c>423 Locked</c> response with the message.
/// </summary>
public sealed class PatientLockedException : Exception
{
    /// <summary>Initializes a new instance of the <see cref="PatientLockedException"/> class.</summary>
    /// <param name="holder">
    /// The name of the user who holds the lock, or <c>null</c> when the lock of the caller has expired.
    /// </param>
    public PatientLockedException(string? holder = null)
        : base(holder is null
            ? "Platnost zámku vypršela. Otevřete úpravy znovu."
            : $"Pacienta právě upravuje {holder}.")
    {
        Holder = holder;
    }

    /// <summary>Gets the name of the user who holds the lock, or <c>null</c> when the lock of the caller has expired.</summary>
    public string? Holder { get; }
}
