using System.Globalization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>Load of linacs LU1–LU5 and a recommendation which one to assign a course to.</summary>
[ApiController]
[Route("api/v1/pristroje")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class PristrojeController : ControllerBase
{
    private readonly ISender _sender;
    public PristrojeController(ISender sender) => _sender = sender;

    /// <summary>
    /// Earliest possible start on each machine from <paramref name="od"/> (default: the serie's start date, or today)
    /// for a course of <paramref name="frakci"/> daily fractions (default: typical for the treatment type from ARIA data).
    /// With <paramref name="serieId"/> and/or <paramref name="technikaId"/> only machines able to treat that
    /// patient/technique are suitable (stereotaxy, children, TBI); the one where the patient can start soonest is recommended.
    /// </summary>
    [HttpGet("doporuceni")]
    public async Task<ActionResult<PristrojeDoporuceniDto>> Doporuceni(
        [FromQuery] string? od = null,
        [FromQuery] int? serieId = null,
        [FromQuery] int? technikaId = null,
        [FromQuery] int? frakci = null,
        CancellationToken ct = default)
    {
        DateOnly? datum = null;
        if (!string.IsNullOrWhiteSpace(od))
        {
            if (!DateOnly.TryParseExact(od, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d))
                return BadRequest(new { error = "Parametr od musí mít tvar RRRR-MM-DD" });
            datum = d;
        }
        return Ok(await _sender.Send(new GetPristrojeDoporuceniQuery(datum, serieId, technikaId, frakci), ct));
    }
}
