using System.Reflection;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace RT_CareFlow.Api.OpenApi;

/// <summary>
/// Makes the schemas say what the API really sends and accepts.
/// <para>
/// The API never writes <c>null</c>: a member without a value is left out of the response. So in a response
/// model a nullable member is optional and not nullable, and every other member is required.
/// A request model (a type named <c>…Command</c>, <c>…Request</c> or <c>…Payload</c>) may carry explicit
/// nulls, so there nullable members stay nullable.
/// </para>
/// </summary>
public sealed class OmittedNullsSchemaFilter : ISchemaFilter
{
    private static readonly string[] s_requestModelSuffixes = ["Command", "Request", "Payload"];

    /// <inheritdoc />
    public void Apply(OpenApiSchema schema, SchemaFilterContext context)
    {
        ArgumentNullException.ThrowIfNull(schema);
        ArgumentNullException.ThrowIfNull(context);

        if (schema.Properties is not { Count: > 0 })
        {
            return;
        }

        bool isRequestModel = s_requestModelSuffixes.Any(suffix => context.Type.Name.EndsWith(suffix, StringComparison.Ordinal));
        var nullability = new NullabilityInfoContext();
        foreach (PropertyInfo member in context.Type.GetProperties(BindingFlags.Public | BindingFlags.Instance))
        {
            string? name = schema.Properties.Keys.FirstOrDefault(key => key.Equals(member.Name, StringComparison.OrdinalIgnoreCase));
            if (name is null)
            {
                continue;
            }

            OpenApiSchema property = schema.Properties[name];
            if (!IsNullable(member, nullability))
            {
                schema.Required.Add(name);
                property.Nullable = false;
            }
            else if (!isRequestModel)
            {
                property.Nullable = false;
            }
        }
    }

    private static bool IsNullable(PropertyInfo member, NullabilityInfoContext nullability) =>
        Nullable.GetUnderlyingType(member.PropertyType) is not null
        || (!member.PropertyType.IsValueType && nullability.Create(member).ReadState == NullabilityState.Nullable);
}
