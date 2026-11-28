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
/// nulls, so there nullable members stay nullable. A member of a request model that is not a parameter of
/// its constructor has a default value, so a client may leave it out and it is not required.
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
                property.Nullable = false;
                if (!isRequestModel || IsConstructorParameter(member, context.Type))
                {
                    schema.Required.Add(name);
                }
            }
            else if (!isRequestModel)
            {
                property.Nullable = false;
            }
        }
    }

    /// <summary>
    /// The values a caller has to give are the parameters of the constructor (the positional members of
    /// a record); every other member is initialised by the type itself.
    /// </summary>
    private static bool IsConstructorParameter(PropertyInfo member, Type type) =>
        type.GetConstructors(BindingFlags.Public | BindingFlags.Instance)
            .SelectMany(constructor => constructor.GetParameters())
            .Any(parameter => string.Equals(parameter.Name, member.Name, StringComparison.Ordinal));

    private static bool IsNullable(PropertyInfo member, NullabilityInfoContext nullability) =>
        Nullable.GetUnderlyingType(member.PropertyType) is not null
        || (!member.PropertyType.IsValueType && nullability.Create(member).ReadState == NullabilityState.Nullable);
}
