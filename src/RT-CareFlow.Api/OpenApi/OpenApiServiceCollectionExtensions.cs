using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.OpenApi.Models;

namespace RT_CareFlow.Api.OpenApi;

/// <summary>
/// Registers the OpenAPI documents of the API. The documents are the single source of truth for the HTTP
/// contract: the frontend types are generated from the internal one (see <c>openapi/</c> in the repository root).
/// </summary>
/// <example>
/// <code>
/// builder.Services.AddApiDocumentation();
/// </code>
/// </example>
public static class OpenApiServiceCollectionExtensions
{
    /// <summary>Name of the document describing the API used by the frontend (<c>/api/v1</c>, JWT).</summary>
    public const string InternalDocument = "internal";

    /// <summary>Name of the document describing the API for external systems (<c>/public/v1</c>, API key).</summary>
    public const string PublicDocument = "public";

    private const string BearerScheme = "Bearer";
    private const string ApiKeyScheme = "ApiKey";

    /// <summary>Adds the OpenAPI generator with the two documents of the API.</summary>
    /// <param name="services">The service collection.</param>
    /// <returns>The same service collection, for chaining.</returns>
    public static IServiceCollection AddApiDocumentation(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc(InternalDocument, new OpenApiInfo { Title = "RT-CareFlow Internal API", Version = "v1" });
            options.SwaggerDoc(PublicDocument, new OpenApiInfo { Title = "RT-CareFlow Public API", Version = "v1" });

            options.AddSecurityDefinition(BearerScheme, new OpenApiSecurityScheme
            {
                Name = "Authorization",
                Type = SecuritySchemeType.Http,
                Scheme = BearerScheme,
                BearerFormat = "JWT",
                In = ParameterLocation.Header,
                Description = "JWT Bearer token for internal API",
            });
            options.AddSecurityDefinition(ApiKeyScheme, new OpenApiSecurityScheme
            {
                Name = "X-Api-Key",
                Type = SecuritySchemeType.ApiKey,
                In = ParameterLocation.Header,
                Description = "API key for public API",
            });
            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = BearerScheme } },
                    Array.Empty<string>()
                },
            });

            // Controllers without an explicit group belong to the internal document.
            options.DocInclusionPredicate((document, api) => api.GroupName is null ? document == InternalDocument : api.GroupName == document);

            options.CustomOperationIds(api => api.ActionDescriptor is ControllerActionDescriptor action
                ? $"{action.ControllerName}_{action.ActionName}"
                : null);
            options.SupportNonNullableReferenceTypes();
            options.SchemaFilter<OmittedNullsSchemaFilter>();
            options.OperationFilter<ErrorResponsesOperationFilter>();

            foreach (string documentationFile in Directory.EnumerateFiles(AppContext.BaseDirectory, "RT-CareFlow.*.xml"))
            {
                options.IncludeXmlComments(documentationFile);
            }
        });

        return services;
    }
}
