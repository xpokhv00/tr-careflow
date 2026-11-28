using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Infrastructure.Services;

/// <summary>Reads the current user from the claims of the HTTP request that is being processed.</summary>
public class CurrentUserService : ICurrentUserService
{
    private const string SystemUserName = "SYSTEM";

    private readonly IHttpContextAccessor _httpContextAccessor;

    /// <summary>Initializes a new instance of the <see cref="CurrentUserService"/> class.</summary>
    /// <param name="httpContextAccessor">Gives access to the current HTTP request, if there is one.</param>
    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        ArgumentNullException.ThrowIfNull(httpContextAccessor);
        _httpContextAccessor = httpContextAccessor;
    }

    /// <summary>
    /// Gets the name of the signed-in user: the name claim, then the claim <c>name</c>, then the user identifier.
    /// Outside of a request and for anonymous requests it is <c>SYSTEM</c>.
    /// </summary>
    public string UserName =>
        _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.Name)?.Value
        ?? _httpContextAccessor.HttpContext?.User.FindFirst("name")?.Value
        ?? _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
        ?? SystemUserName;

    /// <inheritdoc />
    public bool IsInRole(UzivatelRole role)
    {
        ClaimsPrincipal? user = _httpContextAccessor.HttpContext?.User;
        return user?.Identity?.IsAuthenticated == true && user.IsInRole(role.ToString());
    }
}
