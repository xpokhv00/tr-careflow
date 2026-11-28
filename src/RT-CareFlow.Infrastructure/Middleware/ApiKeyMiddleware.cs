using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Primitives;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Middleware;

/// <summary>
/// Protects the public API (every path under <c>/public</c>) with an API key sent in the header
/// <c>X-Api-Key</c>. Requests to other paths pass through untouched.
/// </summary>
/// <example>
/// <code>
/// app.UseMiddleware&lt;ApiKeyMiddleware&gt;();
/// </code>
/// </example>
public class ApiKeyMiddleware
{
    /// <summary>
    /// The key of <see cref="HttpContext.Items"/> under which the name of the calling external system is stored
    /// after its API key was accepted.
    /// </summary>
    public const string ApiKeyNameItem = "ApiKeyName";

    private const string ApiKeyHeader = "X-Api-Key";

    private readonly RequestDelegate _next;

    /// <summary>Initializes a new instance of the <see cref="ApiKeyMiddleware"/> class.</summary>
    /// <param name="next">The next step of the request pipeline.</param>
    public ApiKeyMiddleware(RequestDelegate next)
    {
        ArgumentNullException.ThrowIfNull(next);
        _next = next;
    }

    /// <summary>
    /// Checks the API key of a request to the public API. A missing, unknown or deactivated key ends the
    /// request with <c>401 Unauthorized</c>.
    /// </summary>
    /// <param name="context">The current HTTP request.</param>
    /// <param name="db">The database context used to look the key up.</param>
    /// <returns>A task that completes when the request has been handled.</returns>
    public async Task InvokeAsync(HttpContext context, AppDbContext db)
    {
        if (!context.Request.Path.StartsWithSegments("/public", StringComparison.OrdinalIgnoreCase))
        {
            await _next(context);
            return;
        }

        if (!context.Request.Headers.TryGetValue(ApiKeyHeader, out StringValues apiKey) || string.IsNullOrWhiteSpace(apiKey))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { error = "Missing X-Api-Key header" });
            return;
        }

        string hash = HashKey(apiKey!);
        string? keyName = await db.ApiKlice
            .Where(k => k.KeyHash == hash && k.Aktivni)
            .Select(k => k.Name)
            .FirstOrDefaultAsync(context.RequestAborted);
        if (keyName is null)
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(new { error = "Invalid API key" });
            return;
        }

        // Identifies the calling external system (e.g. for the import log).
        context.Items[ApiKeyNameItem] = keyName;

        await _next(context);
    }

    /// <summary>Computes the hash under which an API key is stored in the database.</summary>
    /// <param name="rawKey">The API key as the external system sends it.</param>
    /// <returns>The SHA-256 hash of the key as 64 lower-case hexadecimal characters.</returns>
    /// <example>
    /// <code>
    /// var apiKey = new ApiKlic { Name = "ARIA", KeyHash = ApiKeyMiddleware.HashKey(rawKey) };
    /// </code>
    /// </example>
    public static string HashKey(string rawKey)
    {
        byte[] bytes = SHA256.HashData(Encoding.UTF8.GetBytes(rawKey));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
