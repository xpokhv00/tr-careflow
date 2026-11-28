using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>The treatment series and their preparation workflow.</summary>
[ApiController]
[Route("api/v1/serie")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class SerieController : ControllerBase
{
    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="SerieController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public SerieController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>Returns one page of the work list of series. All given filters have to match.</summary>
    /// <param name="page">The page number, starting at 1.</param>
    /// <param name="pageSize">The number of series on a page.</param>
    /// <param name="search">Text looked up in the name of the patient, the birth number and the name of the series.</param>
    /// <param name="sortBy">The sort column: "pacient" sorts by the surname of the patient; any other value puts the newest series first.</param>
    /// <param name="sortDesc">Whether <paramref name="sortBy"/> sorts in descending order.</param>
    /// <param name="archivovano">Only archived (or only not archived) series; when left out, both are returned.</param>
    /// <param name="odstraneno">Whether deleted series are returned instead of the existing ones.</param>
    /// <param name="zahajeniOd">The earliest treatment start date.</param>
    /// <param name="zahajeniDo">The latest treatment start date.</param>
    /// <param name="planovaniUzivatelId">Only series planned by this physicist.</param>
    /// <param name="stazeniUzivatelId">Only series downloaded by this physicist.</param>
    /// <param name="pacientId">Only series of this patient.</param>
    /// <param name="kPlanovani">Only series waiting for planning: the contours are drawn but no planning physicist is assigned.</param>
    /// <param name="urgentOvs">Only series whose planning deadline (OVS) falls on today or the next two days.</param>
    /// <param name="konturaceUzivatelId">Only series contoured by this doctor.</param>
    /// <param name="ctSimOd">The earliest CT simulation date.</param>
    /// <param name="ctSimDo">The latest CT simulation date.</param>
    /// <param name="zakresleniOd">The earliest date of drawing the contours.</param>
    /// <param name="zakresleniDo">The latest date of drawing the contours.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The series of the page and the number of all matching series.</returns>
    [HttpGet]
    public async Task<ActionResult<PagedResult<SerieListItemDto>>> GetList(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        [FromQuery] string? sortBy = null,
        [FromQuery] bool sortDesc = false,
        [FromQuery] bool? archivovano = null,
        [FromQuery] bool? odstraneno = null,
        [FromQuery] DateOnly? zahajeniOd = null,
        [FromQuery] DateOnly? zahajeniDo = null,
        [FromQuery] int? planovaniUzivatelId = null,
        [FromQuery] int? stazeniUzivatelId = null,
        [FromQuery] int? pacientId = null,
        [FromQuery] bool kPlanovani = false,
        [FromQuery] bool urgentOvs = false,
        [FromQuery] int? konturaceUzivatelId = null,
        [FromQuery] DateOnly? ctSimOd = null,
        [FromQuery] DateOnly? ctSimDo = null,
        [FromQuery] DateOnly? zakresleniOd = null,
        [FromQuery] DateOnly? zakresleniDo = null,
        CancellationToken ct = default)
    {
        PagedResult<SerieListItemDto> result = await _sender.Send(
            new GetSerieListQuery(
                page,
                pageSize,
                search,
                sortBy,
                sortDesc,
                archivovano,
                odstraneno,
                zahajeniOd,
                zahajeniDo,
                planovaniUzivatelId,
                stazeniUzivatelId,
                pacientId,
                kPlanovani,
                urgentOvs,
                konturaceUzivatelId,
                ctSimOd,
                ctSimDo,
                zakresleniOd,
                zakresleniDo),
            ct);
        return Ok(result);
    }

    /// <summary>Returns one series with its workflow and active courses.</summary>
    /// <param name="id">The identifier of the series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The series; <c>404</c> when it does not exist.</returns>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SerieDetailDto>> GetDetail(int id, CancellationToken ct)
    {
        SerieDetailDto? result = await _sender.Send(new GetSerieDetailQuery(id), ct);
        if (result is null)
        {
            return NotFound();
        }

        return Ok(result);
    }

    /// <summary>Opens a new series for a patient.</summary>
    /// <param name="cmd">The values of the new series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>201</c> with the saved series; <c>400</c> when the values are not valid.</returns>
    [HttpPost]
    [ProducesResponseType(typeof(SerieDetailDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<SerieDetailDto>> Create([FromBody] CreateSerieCommand cmd, CancellationToken ct)
    {
        SerieDetailDto result = await _sender.Send(cmd, ct);
        return CreatedAtAction(nameof(GetDetail), new { id = result.SerieID }, result);
    }

    /// <summary>Changes a series, typically to record the next workflow step.</summary>
    /// <param name="id">The identifier of the series; it overrides the identifier in the body.</param>
    /// <param name="cmd">The new values of the whole series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The series after the change; <c>400</c> when the values are not valid; <c>404</c> when it does not exist.</returns>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<SerieDetailDto>> Update(int id, [FromBody] UpdateSerieCommand cmd, CancellationToken ct)
    {
        SerieDetailDto result = await _sender.Send(cmd with { SerieId = id }, ct);
        return Ok(result);
    }

    /// <summary>Moves a series to the archive.</summary>
    /// <param name="id">The identifier of the series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>204</c>; <c>404</c> when the series does not exist.</returns>
    [HttpPost("{id:int}/archive")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Archive(int id, CancellationToken ct)
    {
        await _sender.Send(new ArchiveSerieCommand(id), ct);
        return NoContent();
    }

    /// <summary>Takes a series out of the archive.</summary>
    /// <param name="id">The identifier of the series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>204</c>; <c>404</c> when the series does not exist.</returns>
    [HttpPost("{id:int}/restore")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Restore(int id, CancellationToken ct)
    {
        await _sender.Send(new RestoreSerieCommand(id), ct);
        return NoContent();
    }
}
