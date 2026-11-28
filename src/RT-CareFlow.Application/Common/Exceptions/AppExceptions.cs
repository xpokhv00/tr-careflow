using FluentValidation.Results;

namespace RT_CareFlow.Application.Common.Exceptions;

/// <summary>
/// Thrown when a command or query does not pass its validators.
/// The API turns it into a <c>400 Bad Request</c> response that lists the errors per property.
/// </summary>
public class ValidationException : Exception
{
    /// <summary>Initializes a new instance of the <see cref="ValidationException"/> class.</summary>
    /// <param name="failures">The failures reported by the validators.</param>
    /// <exception cref="ArgumentNullException">Thrown when <paramref name="failures"/> is <c>null</c>.</exception>
    public ValidationException(IEnumerable<ValidationFailure> failures)
        : base("One or more validation failures occurred.")
    {
        ArgumentNullException.ThrowIfNull(failures);

        Errors = failures
            .GroupBy(failure => failure.PropertyName, failure => failure.ErrorMessage)
            .ToDictionary(group => group.Key, group => group.ToArray());
    }

    /// <summary>Gets the error messages grouped by the name of the invalid property.</summary>
    public IDictionary<string, string[]> Errors { get; }
}

/// <summary>Thrown when a requested entity does not exist.</summary>
public class NotFoundException : Exception
{
    /// <summary>Initializes a new instance of the <see cref="NotFoundException"/> class.</summary>
    /// <param name="name">The name of the entity type.</param>
    /// <param name="key">The key that was looked up.</param>
    /// <exception cref="ArgumentNullException">Thrown when <paramref name="name"/> or <paramref name="key"/> is <c>null</c>.</exception>
    public NotFoundException(string name, object key)
        : base($"Entity \"{name}\" with key {key} was not found.")
    {
        ArgumentNullException.ThrowIfNull(name);
        ArgumentNullException.ThrowIfNull(key);
    }
}
