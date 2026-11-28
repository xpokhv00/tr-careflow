using System.Text.Json;
using System.Text.Json.Serialization;
using RT_CareFlow.Api.Contracts;
using RT_CareFlow.Application.Common.Exceptions;

namespace RT_CareFlow.Api.Middleware;

/// <summary>
/// Turns exceptions that escape the request pipeline into JSON error responses:
/// a failed validation into <c>400</c>, an action the role of the user does not allow into <c>403</c>,
/// a missing entity into <c>404</c>, a patient locked for editing into <c>423</c> and anything else into <c>500</c>.
/// </summary>
/// <example>
/// <code>
/// app.UseMiddleware&lt;GlobalExceptionMiddleware&gt;();
/// </code>
/// </example>
public class GlobalExceptionMiddleware
{
    private const string JsonContentType = "application/json";

    private static readonly JsonSerializerOptions s_jsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    /// <summary>Initializes a new instance of the <see cref="GlobalExceptionMiddleware"/> class.</summary>
    /// <param name="next">The next step of the request pipeline.</param>
    /// <param name="logger">The logger.</param>
    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        ArgumentNullException.ThrowIfNull(next);
        ArgumentNullException.ThrowIfNull(logger);

        _next = next;
        _logger = logger;
    }

    /// <summary>Runs the rest of the pipeline and writes an error response when it throws.</summary>
    /// <param name="context">The current HTTP request.</param>
    /// <returns>A task that completes when the request has been handled.</returns>
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (ValidationException ex)
        {
            await WriteAsync(context, StatusCodes.Status400BadRequest, new ApiErrorResponse
            {
                Type = ApiErrorResponse.ValidationErrorType,
                Errors = ex.Errors,
            });
        }
        catch (ForbiddenException ex)
        {
            await WriteAsync(context, StatusCodes.Status403Forbidden, new ApiErrorResponse { Error = ex.Message });
        }
        catch (PatientLockedException ex)
        {
            await WriteAsync(context, StatusCodes.Status423Locked, new ApiErrorResponse { Error = ex.Message, Holder = ex.Holder });
        }
        catch (KeyNotFoundException ex)
        {
            await WriteAsync(context, StatusCodes.Status404NotFound, new ApiErrorResponse { Error = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await WriteAsync(context, StatusCodes.Status500InternalServerError, new ApiErrorResponse { Error = "An unexpected error occurred." });
        }
    }

    private static Task WriteAsync(HttpContext context, int statusCode, ApiErrorResponse body)
    {
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = JsonContentType;
        return context.Response.WriteAsync(JsonSerializer.Serialize(body, s_jsonOptions));
    }
}
