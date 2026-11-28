namespace RT_CareFlow.Application.Common.Exceptions;

public sealed class PatientLockedException(string? holder = null)
    : Exception(holder is null
        ? "Platnost zámku vypršela. Otevřete úpravy znovu."
        : $"Pacienta právě upravuje {holder}.")
{
    public string? Holder { get; } = holder;
}
