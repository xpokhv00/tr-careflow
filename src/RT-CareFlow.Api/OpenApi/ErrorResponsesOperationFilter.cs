using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.OpenApi.Models;
using RT_CareFlow.Api.Contracts;
using RT_CareFlow.Api.Controllers;
using RT_CareFlow.Infrastructure.Persistence;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace RT_CareFlow.Api.OpenApi;

/// <summary>
/// Documents the error responses every operation can produce: <c>400</c> and <c>404</c> with the common
/// error body, and <c>401</c> for operations that need a signed-in user or an API key.
/// An operation of the internal API that changes data can also be refused with <c>403</c> (the role of
/// the user does not allow it) and with <c>423</c> (the patient is locked for editing), and it accepts the
/// token of the caller's edit lock in the header <c>X-Patient-Edit-Token</c>.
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
            if (!HttpMethods.IsGet(context.ApiDescription.HttpMethod ?? HttpMethods.Get))
            {
                // The operations that manage the lock itself carry its token in the route.
                bool managesEditLock = context.ApiDescription.ActionDescriptor is ControllerActionDescriptor action
                    && action.ControllerTypeInfo == typeof(PatientEditLockController);
                AddWriteGuards(operation, errorSchema, acceptsEditToken: !managesEditLock);
            }
        }
    }

    /// <summary>
    /// Every change of a patient, a series or a course is checked against the role of the user and the
    /// edit lock of the patient, wherever in the API it is made.
    /// </summary>
    private static void AddWriteGuards(OpenApiOperation operation, OpenApiSchema errorSchema, bool acceptsEditToken)
    {
        AddResponse(operation, StatusCodes.Status403Forbidden, "The signed-in user is not allowed to make this change.", errorSchema);
        AddResponse(
            operation,
            StatusCodes.Status423Locked,
            "The patient is being edited by somebody else, or the edit lock of the caller has expired or is missing.",
            errorSchema);

        if (!acceptsEditToken)
        {
            return;
        }

        operation.Parameters.Add(new OpenApiParameter
        {
            Name = PatientEditLocks.TokenHeaderName,
            In = ParameterLocation.Header,
            Required = false,
            Description = "The token of the edit lock the caller holds on the patient that the request changes "
                + "(see the edit-lock operations). Without it the change is refused while somebody else is editing the patient.",
            Schema = new OpenApiSchema { Type = "string", Format = "uuid" },
        });
    }

    private static void AddResponse(OpenApiOperation operation, int statusCode, string description, OpenApiSchema? schema)
    {
        var response = new OpenApiResponse { Description = description };
        if (schema is not null)
        {
            response.Content[JsonContentType] = new OpenApiMediaType { Schema = schema };
        }

        operation.Responses.TryAdd(statusCode.ToString(CultureInfo.InvariantCulture), response);
    }
}
