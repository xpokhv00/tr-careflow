using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using RT_CareFlow.Domain.Interfaces;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
[AllowAnonymous]
[ApiExplorerSettings(GroupName = "internal")]
public class AuthController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IWebHostEnvironment _env;

    public AuthController(IAppDbContext db, IConfiguration config, IWebHostEnvironment env)
    {
        _db = db;
        _config = config;
        _env = env;
    }

    /// <summary>
    /// Development-only: issues a JWT for an existing user by ExternalID.
    /// In production, tokens come from the external identity provider.
    /// </summary>
    [HttpPost("dev-token")]
    public async Task<IActionResult> DevToken([FromBody] DevTokenRequest req, CancellationToken ct)
    {
        if (!_env.IsDevelopment())
            return NotFound();

        var user = await _db.Uzivatele
            .FirstOrDefaultAsync(u => u.ExternalID == req.ExternalId && u.Aktivni, ct);

        if (user is null)
            return Unauthorized(new { error = $"Uživatel '{req.ExternalId}' nenalezen nebo není aktivní" });

        var jwtSection = _config.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSection["Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.UzivatelID.ToString()),
            new Claim(ClaimTypes.Name, user.ExternalID ?? user.UzivatelID.ToString()),
            new Claim("name", $"{user.LastName} {user.FirstName}"),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
        };

        var token = new JwtSecurityToken(
            issuer: jwtSection["Issuer"],
            audience: jwtSection["Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: creds
        );

        return Ok(new
        {
            token = new JwtSecurityTokenHandler().WriteToken(token),
            expiresIn = 28800,
            user = new { user.UzivatelID, user.ExternalID, fullName = $"{user.LastName} {user.FirstName}", role = user.Role.ToString() }
        });
    }

    /// <summary>
    /// Returns active users (for the dev login picker). Development only.
    /// </summary>
    [HttpGet("dev-users")]
    public async Task<IActionResult> DevUsers(CancellationToken ct)
    {
        if (!_env.IsDevelopment())
            return NotFound();

        var users = await _db.Uzivatele
            .Where(u => u.Aktivni)
            .OrderBy(u => u.Role)
            .ThenBy(u => u.LastName)
            .Select(u => new { u.UzivatelID, u.ExternalID, fullName = u.LastName + " " + u.FirstName, role = u.Role.ToString() })
            .ToListAsync(ct);

        return Ok(users);
    }
}

public record DevTokenRequest(string ExternalId);
