using Microsoft.OpenApi;
using Microsoft.OpenApi.Extensions;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.Swagger;

namespace RT_CareFlow.Api.OpenApi;

/// <summary>
/// Writes the OpenAPI documents to files without starting the server or touching the database.
/// Used to refresh the committed contract in <c>openapi/</c> from which the frontend types are generated.
/// </summary>
/// <example>
/// <code>
/// dotnet run --project src/RT-CareFlow.Api -- --export-openapi ../../openapi
/// </code>
/// </example>
public static class OpenApiExport
{
    /// <summary>Command-line option that switches the application to export mode; its value is the output folder.</summary>
    public const string Option = "export-openapi";

    private static readonly string[] s_documents =
    [
        OpenApiServiceCollectionExtensions.InternalDocument,
        OpenApiServiceCollectionExtensions.PublicDocument,
    ];

    /// <summary>Writes every OpenAPI document as <c>&lt;name&gt;.json</c> into the given folder.</summary>
    /// <param name="services">The application services.</param>
    /// <param name="folder">Output folder; a relative path is resolved against the working directory.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>The full paths of the written files.</returns>
    public static async Task<IReadOnlyList<string>> WriteAsync(
        IServiceProvider services,
        string folder,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentException.ThrowIfNullOrWhiteSpace(folder);

        string target = Path.GetFullPath(folder);
        Directory.CreateDirectory(target);

        await using AsyncServiceScope scope = services.CreateAsyncScope();
        ISwaggerProvider provider = scope.ServiceProvider.GetRequiredService<ISwaggerProvider>();

        var written = new List<string>();
        foreach (string name in s_documents)
        {
            OpenApiDocument document = provider.GetSwagger(name);
            string path = Path.Combine(target, $"{name}.json");
            string json = document.SerializeAsJson(OpenApiSpecVersion.OpenApi3_0).ReplaceLineEndings("\n");
            await File.WriteAllTextAsync(path, json.TrimEnd('\n') + "\n", cancellationToken);
            written.Add(path);
        }

        return written;
    }
}
