namespace RT_CareFlow.Application.Common.Exceptions;

/// <summary>
/// Thrown when the signed-in user is not allowed to do what was requested.
/// The API turns it into a <c>403 Forbidden</c> response with the message.
/// </summary>
public class ForbiddenException : Exception
{
    /// <summary>Initializes a new instance of the <see cref="ForbiddenException"/> class.</summary>
    /// <param name="message">The reason, in Czech, as it is shown to the user.</param>
    public ForbiddenException(string message)
        : base(message)
    {
    }
}
