using FluentValidation;
using FluentValidation.Results;
using MediatR;

namespace RT_CareFlow.Application.Common;

/// <summary>
/// MediatR pipeline step that runs every validator registered for a request before its handler.
/// An invalid request never reaches the handler.
/// </summary>
/// <typeparam name="TRequest">The type of the command or query.</typeparam>
/// <typeparam name="TResponse">The type of the result.</typeparam>
/// <example>
/// <code>
/// services.AddMediatR(cfg => cfg.AddBehavior(typeof(IPipelineBehavior&lt;,&gt;), typeof(ValidationBehaviour&lt;,&gt;)));
/// </code>
/// </example>
public class ValidationBehaviour<TRequest, TResponse> : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private readonly IEnumerable<IValidator<TRequest>> _validators;

    /// <summary>Initializes a new instance of the <see cref="ValidationBehaviour{TRequest, TResponse}"/> class.</summary>
    /// <param name="validators">The validators registered for the request type; may be empty.</param>
    public ValidationBehaviour(IEnumerable<IValidator<TRequest>> validators)
    {
        ArgumentNullException.ThrowIfNull(validators);
        _validators = validators;
    }

    /// <summary>Validates the request and, when it is valid, passes it on.</summary>
    /// <param name="request">The command or query.</param>
    /// <param name="next">The rest of the pipeline, ending with the handler.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The result of the handler.</returns>
    /// <exception cref="Exceptions.ValidationException">Thrown when at least one validator reports a failure.</exception>
    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken ct)
    {
        if (!_validators.Any())
        {
            return await next();
        }

        var context = new ValidationContext<TRequest>(request);
        List<ValidationFailure> failures = _validators
            .Select(validator => validator.Validate(context))
            .SelectMany(result => result.Errors)
            .Where(failure => failure is not null)
            .ToList();

        if (failures.Count != 0)
        {
            throw new Exceptions.ValidationException(failures);
        }

        return await next();
    }
}
