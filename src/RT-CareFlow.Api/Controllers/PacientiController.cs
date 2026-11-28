using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("api/v1/pacienti")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class PacientiController : ControllerBase
{
    private readonly ISender _sender;
    public PacientiController(ISender sender) => _sender = sender;

    [HttpGet]
    public async Task<ActionResult<PagedResult<PacientDto>>> GetList(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        [FromQuery] int? pacientId = null,
        CancellationToken ct = default)
    {
        var result = await _sender.Send(new GetPacientListQuery(page, pageSize, search, pacientId), ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PacientDetailDto>> GetDetail(int id, CancellationToken ct)
    {
        var result = await _sender.Send(new GetPacientDetailQuery(id), ct);
        if (result is null) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<PacientDto>> Create([FromBody] CreatePacientCommand cmd, CancellationToken ct)
    {
        var result = await _sender.Send(cmd, ct);
        return CreatedAtAction(nameof(GetDetail), new { id = result.PacientID }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<PacientDto>> Update(int id, [FromBody] UpdatePacientCommand cmd, CancellationToken ct)
    {
        if (id != cmd.PacientId) return BadRequest();
        var result = await _sender.Send(cmd, ct);
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _sender.Send(new DeletePacientCommand(id), ct);
        return NoContent();
    }
}
