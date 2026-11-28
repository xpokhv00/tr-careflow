using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using RT_CareFlow.Api.Contracts;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// Sign-in for local development: issues JWT tokens for the existing workers, so that the application can
/// be used without an identity provider. Outside of the Development environment every endpoint answers
/// <c>404 Not Found</c>.
/// </summary>
[ApiController]
[Route("api/v1/auth")]
[AllowAnonymous]
[ApiExplorerSettings(GroupName = "internal")]
public class AuthController : ControllerBase
{
    private const int TokenLifetimeSeconds = 8 * 60 * 60;

    private readonly IAppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IWebHostEnvironment _env;

    /// <summary>Initializes a new instance of the <see cref="AuthController"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="config">The application configuration with the section <c>Jwt</c>.</param>
    /// <param name="env">The hosting environment, which tells whether the application runs in development.</param>
    public AuthController(IAppDbContext db, IConfiguration config, IWebHostEnvironment env)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(config);
        ArgumentNullException.ThrowIfNull(env);

        _db = db;
        _config = config;
        _env = env;
    }

    /// <summary>
    /// Development-only: issues a JWT, valid for eight hours, for an existing active worker.
    /// In production, tokens come from the external identity provider.
    /// </summary>
    /// <param name="req">The identifier of the worker to sign in as.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>
    /// The token with its lifetime in seconds and the signed-in worker; <c>401</c> when the worker does not
    /// exist or is not active; <c>404</c> outside of the Development environment.
    /// </returns>
    [HttpPost("dev-token")]
    [ProducesResponseType(typeof(DevTokenResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<DevTokenResponse>> DevToken([FromBody] DevTokenRequest req, CancellationToken ct)
    {
        if (!_env.IsDevelopment())
        {
            return NotFound();
        }

        Uzivatel? user = await _db.Uzivatele
            .FirstOrDefaultAsync(u => u.UzivatelID == req.UzivatelId && u.Aktivni, ct);

        if (user is null)
        {
            return Unauthorized(new ApiErrorResponse { Error = $"Uživatel {req.UzivatelId} nenalezen nebo není aktivní" });
        }

        IConfigurationSection jwtSection = _config.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSection["Key"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        string userId = user.UzivatelID.ToString(CultureInfo.InvariantCulture);
        Claim[] claims =
        [
            new Claim(ClaimTypes.NameIdentifier, userId),
            new Claim(ClaimTypes.Name, user.ExternalID ?? userId),
            new Claim("name", $"{user.LastName} {user.FirstName}"),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
        ];

        var token = new JwtSecurityToken(
            issuer: jwtSection["Issuer"],
            audience: jwtSection["Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddSeconds(TokenLifetimeSeconds),
            signingCredentials: credentials);

        return Ok(new DevTokenResponse(
            new JwtSecurityTokenHandler().WriteToken(token),
            TokenLifetimeSeconds,
            new DevUserDto(user.UzivatelID, user.ExternalID, $"{user.LastName} {user.FirstName}", user.Role)));
    }

    /// <summary>
    /// Returns active users (for the dev login picker). Development only.
    /// </summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The active workers ordered by role and surname; <c>404</c> outside of the Development environment.</returns>
    [HttpGet("dev-users")]
    public async Task<ActionResult<IReadOnlyList<DevUserDto>>> DevUsers(CancellationToken ct)
    {
        if (!_env.IsDevelopment())
        {
            return NotFound();
        }

        List<DevUserDto> users = await _db.Uzivatele
            .Where(u => u.Aktivni)
            .OrderBy(u => u.Role)
            .ThenBy(u => u.LastName)
            .Select(u => new DevUserDto(u.UzivatelID, u.ExternalID, u.LastName + " " + u.FirstName, u.Role))
            .ToListAsync(ct);

        return Ok(users);
    }
}

/// <summary>The body of the development sign-in request.</summary>
/// <param name="UzivatelId">The identifier of the worker to sign in as.</param>
public record DevTokenRequest(int UzivatelId);
