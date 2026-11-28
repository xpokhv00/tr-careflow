using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi.Models;
using RT_CareFlow.Api.Contracts;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace RT_CareFlow.Api.OpenApi;

/// <summary>
/// Documents the error responses every operation can produce: <c>400</c> and <c>404</c> with the common
/// error body, and <c>401</c> for operations that need a signed-in user or an API key.
/// </summary>
public sealed class ErrorResponsesOperationFilter : IOperationFilter
{
    private const string JsonContentType = "application/json";

    /// <inheritdoc />
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        ArgumentNullException.ThrowIfNull(operation);
        ArgumentNullException.ThrowIfNull(context);

        OpenApiSchema errorSchema = context.SchemaGenerator.GenerateSchema(typeof(ApiErrorResponse), context.SchemaRepository);
        AddResponse(operation, StatusCodes.Status400BadRequest, "The request is not valid.", errorSchema);
        AddResponse(operation, StatusCodes.Status404NotFound, "The requested record does not exist.", errorSchema);

        IList<object> metadata = context.ApiDescription.ActionDescriptor.EndpointMetadata;
        if (context.DocumentName == OpenApiServiceCollectionExtensions.PublicDocument)
        {
            AddResponse(operation, StatusCodes.Status401Unauthorized, "The API key is missing or not valid.", errorSchema);
        }
        else if (metadata.OfType<IAuthorizeData>().Any() && !metadata.OfType<IAllowAnonymous>().Any())
        {
            AddResponse(operation, StatusCodes.Status401Unauthorized, "The access token is missing or not valid.", schema: null);
        }
    }

    private static void AddResponse(OpenApiOperation operation, int statusCode, string description, OpenApiSchema? schema)
    {
        var response = new OpenApiResponse { Description = description };
        if (schema is not null)
        {
            response.Content[JsonContentType] = new OpenApiMediaType { Schema = schema };
        }

        operation.Responses.TryAdd(statusCode.ToString(System.Globalization.CultureInfo.InvariantCulture), response);
    }
}
