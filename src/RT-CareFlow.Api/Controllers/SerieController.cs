using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using System.Security.Claims;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("api/v1/serie")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class SerieController : ControllerBase
{
    private readonly ISender _sender;
    public SerieController(ISender sender) => _sender = sender;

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
        var result = await _sender.Send(new GetSerieListQuery(page, pageSize, search, sortBy, sortDesc, archivovano, odstraneno, zahajeniOd, zahajeniDo, planovaniUzivatelId, stazeniUzivatelId, pacientId, kPlanovani, urgentOvs, konturaceUzivatelId, ctSimOd, ctSimDo, zakresleniOd, zakresleniDo), ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SerieDetailDto>> GetDetail(int id, CancellationToken ct)
    {
        var result = await _sender.Send(new GetSerieDetailQuery(id), ct);
        if (result is null) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<SerieDetailDto>> Create([FromBody] CreateSerieCommand cmd, CancellationToken ct)
    {
        var result = await _sender.Send(cmd, ct);
        return CreatedAtAction(nameof(GetDetail), new { id = result.SerieID }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<SerieDetailDto>> Update(int id, [FromBody] UpdateSerieCommand cmd, CancellationToken ct)
    {
        var result = await _sender.Send(cmd with { SerieId = id }, ct);
        return Ok(result);
    }

    public record WorkflowStageRequest(DateTime? PlannedAt);

    [HttpPost("{id:int}/workflow/{stage}")]
    public async Task<IActionResult> RecordStage(int id, SerieWorkflowStage stage, WorkflowStageRequest request, CancellationToken ct)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) || userId <= 0)
            return Forbid();
        if (!Request.Headers.ContainsKey("X-Patient-Edit-Token"))
            return StatusCode(StatusCodes.Status423Locked, new { error = "Nejprve získejte zámek pacienta." });
        if (!Enum.IsDefined(stage))
            return BadRequest();
        if (stage == SerieWorkflowStage.Planovani && request.PlannedAt is not { Kind: DateTimeKind.Unspecified })
            return BadRequest(new { error = "Zadejte datum a čas plánování." });

        await _sender.Send(new RecordSerieWorkflowStageCommand(id, stage, userId, request.PlannedAt), ct);
        return NoContent();
    }

    [HttpPost("{id:int}/archive")]
    public async Task<IActionResult> Archive(int id, CancellationToken ct)
    {
        await _sender.Send(new ArchiveSerieCommand(id), ct);
        return NoContent();
    }

    [HttpPost("{id:int}/restore")]
    public async Task<IActionResult> Restore(int id, CancellationToken ct)
    {
        await _sender.Send(new RestoreSerieCommand(id), ct);
        return NoContent();
    }
}
