using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>Workload statistics of the department.</summary>
[ApiController]
[Route("api/v1/statistics")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class StatisticsController : ControllerBase
{
    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="StatisticsController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public StatisticsController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>Returns the numbers of courses per accelerator and location and of series per physicist and doctor.</summary>
    /// <param name="zahajeniOd">The earliest treatment start date of the counted series.</param>
    /// <param name="zahajeniDo">The latest treatment start date of the counted series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The four statistics.</returns>
    [HttpGet]
    public async Task<ActionResult<StatisticsDto>> Get(
        [FromQuery] DateOnly? zahajeniOd = null,
        [FromQuery] DateOnly? zahajeniDo = null,
        CancellationToken ct = default)
    {
        StatisticsDto result = await _sender.Send(new GetStatisticsQuery(zahajeniOd, zahajeniDo), ct);
        return Ok(result);
    }

    /// <summary>Returns the table of plans: the series of every physicist (or doctor) split by irradiation technique.</summary>
    /// <param name="od">The earliest treatment start date of the counted series.</param>
    /// <param name="doDate">The latest treatment start date of the counted series.</param>
    /// <param name="typ">Whose plans are counted: <c>Fyzici</c> for physicists (the default) or <c>Lekari</c> for doctors. The value is not case-sensitive.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The table of plans.</returns>
    [HttpGet("plany")]
    public async Task<ActionResult<PlanStatisticsDto>> GetPlany(
        [FromQuery] DateOnly? od = null,
        [FromQuery] DateOnly? doDate = null,
        [FromQuery] PlanStatisticsTyp typ = PlanStatisticsTyp.Fyzici,
        CancellationToken ct = default)
    {
        PlanStatisticsDto result = await _sender.Send(new GetPlanStatisticsQuery(od, doDate, typ), ct);
        return Ok(result);
    }
}
