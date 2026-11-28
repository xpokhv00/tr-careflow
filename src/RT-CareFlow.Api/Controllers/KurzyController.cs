using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("api/v1/serie/{serieId:int}/kurzy")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class KurzyController : ControllerBase
{
    private readonly ISender _sender;
    public KurzyController(ISender sender) => _sender = sender;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<KurzDto>>> GetList(int serieId, [FromQuery] bool archived, CancellationToken ct)
    {
        var result = await _sender.Send(new GetKurzListQuery(serieId, archived), ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<KurzDto>> GetDetail(int serieId, int id, CancellationToken ct)
    {
        var result = await _sender.Send(new GetKurzDetailQuery(id), ct);
        if (result is null) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<KurzDto>> Create(int serieId, [FromBody] CreateKurzCommand cmd, CancellationToken ct)
    {
        if (serieId != cmd.SerieId) return BadRequest();
        var result = await _sender.Send(cmd, ct);
        return CreatedAtAction(nameof(GetDetail), new { serieId, id = result.KurzID }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<KurzDto>> Update(int serieId, int id, [FromBody] UpdateKurzCommand cmd, CancellationToken ct)
    {
        if (id != cmd.KurzId) return BadRequest();
        var result = await _sender.Send(cmd, ct);
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int serieId, int id, CancellationToken ct)
    {
        await _sender.Send(new DeleteKurzCommand(id), ct);
        return NoContent();
    }

    [HttpPost("{id:int}/restore")]
    public async Task<IActionResult> Restore(int serieId, int id, CancellationToken ct)
    {
        await _sender.Send(new RestoreKurzCommand(id), ct);
        return NoContent();
    }
}
