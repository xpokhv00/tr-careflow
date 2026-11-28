using System.Globalization;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/lu-dashboard")]
[ApiExplorerSettings(GroupName = "internal")]
public sealed class LuDashboardController(ISender sender) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<LuDashboardDto>> Get([FromQuery] string? date, CancellationToken ct)
    {
        if (!DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture,
                DateTimeStyles.None, out var selected) ||
            selected < DateOnly.MinValue.AddDays(3) || selected > DateOnly.MaxValue.AddDays(-3))
        {
            ModelState.AddModelError(nameof(date), "Choose a valid calendar date in yyyy-MM-dd format.");
            return ValidationProblem();
        }

        return Ok(await sender.Send(new GetLuDashboardQuery(selected), ct));
    }
}
