using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("api/v1/statistics")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class StatisticsController : ControllerBase
{
    private readonly ISender _sender;
    public StatisticsController(ISender sender) => _sender = sender;

    [HttpGet]
    public async Task<ActionResult<StatisticsDto>> Get(
        [FromQuery] DateOnly? zahajeniOd = null,
        [FromQuery] DateOnly? zahajeniDo = null,
        CancellationToken ct = default)
    {
        var result = await _sender.Send(new GetStatisticsQuery(zahajeniOd, zahajeniDo), ct);
        return Ok(result);
    }

    [HttpGet("plany")]
    public async Task<ActionResult<PlanStatisticsDto>> GetPlany(
        [FromQuery] DateOnly? od = null,
        [FromQuery] DateOnly? doDate = null,
        [FromQuery] string typ = "fyzici",
        CancellationToken ct = default)
    {
        var result = await _sender.Send(new GetPlanStatisticsQuery(od, doDate, typ), ct);
        return Ok(result);
    }
}

