namespace RT_CareFlow.Api.Contracts;

/// <summary>
/// Body of an error response. Which members are present depends on the kind of error:
/// a failed validation has <see cref="Type"/> and <see cref="Errors"/>, any other error has <see cref="Error"/>
/// (a patient locked by somebody else also has <see cref="Holder"/>),
/// and a request the framework could not read has <see cref="Title"/> and <see cref="Errors"/>.
/// </summary>
public sealed record ApiErrorResponse
{
    /// <summary>Type name of a validation failure produced by the application.</summary>
    public const string ValidationErrorType = "ValidationError";

    /// <summary>Gets the kind of error; <c>ValidationError</c> for a failed validation.</summary>
    public string? Type { get; init; }

    /// <summary>Gets the message of an error that is not tied to particular fields.</summary>
    public string? Error { get; init; }

    /// <summary>
    /// Gets the name of the user who is editing the patient, when the request was refused (<c>423</c>)
    /// because that user holds the edit lock. It is missing when the caller's own lock has expired.
    /// </summary>
    public string? Holder { get; init; }

    /// <summary>Gets the summary of a request the framework rejected before it reached the application.</summary>
    public string? Title { get; init; }

    /// <summary>Gets the validation messages keyed by the name of the invalid field.</summary>
    public IDictionary<string, string[]>? Errors { get; init; }
}
