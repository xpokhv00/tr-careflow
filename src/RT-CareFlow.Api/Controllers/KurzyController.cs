using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>The courses of one series.</summary>
[ApiController]
[Route("api/v1/serie/{serieId:int}/kurzy")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class KurzyController : ControllerBase
{
    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="KurzyController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public KurzyController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>Returns the courses of the series.</summary>
    /// <param name="serieId">The identifier of the series.</param>
    /// <param name="archived">When <c>true</c>, the deleted courses are returned instead of the active ones.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The courses.</returns>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<KurzDto>>> GetList(int serieId, [FromQuery] bool archived, CancellationToken ct)
    {
        IReadOnlyList<KurzDto> result = await _sender.Send(new GetKurzListQuery(serieId, archived), ct);
        return Ok(result);
    }

    /// <summary>Returns one course.</summary>
    /// <param name="serieId">The identifier of the series from the route; the course is looked up by <paramref name="id"/> only.</param>
    /// <param name="id">The identifier of the course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The course; <c>404</c> when it does not exist.</returns>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<KurzDto>> GetDetail(int serieId, int id, CancellationToken ct)
    {
        KurzDto? result = await _sender.Send(new GetKurzDetailQuery(id), ct);
        if (result is null)
        {
            return NotFound();
        }

        return Ok(result);
    }

    /// <summary>Adds a course to the series.</summary>
    /// <param name="serieId">The identifier of the series; it has to match the one in the body.</param>
    /// <param name="cmd">The values of the new course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>201</c> with the saved course; <c>400</c> when the identifiers of the series do not match.</returns>
    [HttpPost]
    [ProducesResponseType(typeof(KurzDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<KurzDto>> Create(int serieId, [FromBody] CreateKurzCommand cmd, CancellationToken ct)
    {
        if (serieId != cmd.SerieId)
        {
            return BadRequest();
        }

        KurzDto result = await _sender.Send(cmd, ct);
        return CreatedAtAction(nameof(GetDetail), new { serieId, id = result.KurzID }, result);
    }

    /// <summary>Changes a course.</summary>
    /// <param name="serieId">The identifier of the series from the route.</param>
    /// <param name="id">The identifier of the course; it has to match the one in the body.</param>
    /// <param name="cmd">The new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The course after the change; <c>400</c> when the identifiers of the course do not match; <c>404</c> when it does not exist.</returns>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<KurzDto>> Update(int serieId, int id, [FromBody] UpdateKurzCommand cmd, CancellationToken ct)
    {
        if (id != cmd.KurzId)
        {
            return BadRequest();
        }

        KurzDto result = await _sender.Send(cmd, ct);
        return Ok(result);
    }

    /// <summary>Deletes a course. The course is only marked as inactive and can be restored.</summary>
    /// <param name="serieId">The identifier of the series from the route.</param>
    /// <param name="id">The identifier of the course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>204</c>; <c>404</c> when the course does not exist.</returns>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(int serieId, int id, CancellationToken ct)
    {
        await _sender.Send(new DeleteKurzCommand(id), ct);
        return NoContent();
    }

    /// <summary>Brings a deleted course back.</summary>
    /// <param name="serieId">The identifier of the series from the route.</param>
    /// <param name="id">The identifier of the course.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>204</c>; <c>404</c> when the course does not exist.</returns>
    [HttpPost("{id:int}/restore")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Restore(int serieId, int id, CancellationToken ct)
    {
        await _sender.Send(new RestoreKurzCommand(id), ct);
        return NoContent();
    }
}
