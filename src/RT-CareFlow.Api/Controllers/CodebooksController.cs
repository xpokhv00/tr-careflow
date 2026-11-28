using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("api/v1/codebooks")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class CodebooksController : ControllerBase
{
    private readonly ISender _sender;
    public CodebooksController(ISender sender) => _sender = sender;

    [HttpGet("uzivatele")]
    public async Task<ActionResult<IReadOnlyList<UzivatelDto>>> GetUzivatele(
        [FromQuery] UzivatelRole? role = null,
        [FromQuery] bool? aktivni = null,
        CancellationToken ct = default)
    {
        var result = await _sender.Send(new GetUzivatelListQuery(role, aktivni), ct);
        return Ok(result);
    }

    [HttpGet("lokality")]
    public async Task<ActionResult<IReadOnlyList<LokalitaDto>>> GetLokality(
        [FromQuery] bool? aktivni = null, CancellationToken ct = default)
        => Ok(await _sender.Send(new GetLokalitaListQuery(aktivni), ct));

    [HttpPost("lokality")]
    public async Task<ActionResult<LokalitaDto>> CreateLokalita([FromBody] CreateLokalitaCommand cmd, CancellationToken ct)
        => Ok(await _sender.Send(cmd, ct));

    [HttpPut("lokality/{id:int}")]
    public async Task<ActionResult<LokalitaDto>> UpdateLokalita(int id, [FromBody] UpdateLokalitaCommand cmd, CancellationToken ct)
        => Ok(await _sender.Send(cmd with { Id = id }, ct));

    [HttpGet("techniky")]
    public async Task<ActionResult<IReadOnlyList<TechnikaDto>>> GetTechniky(
        [FromQuery] bool? aktivni = null, CancellationToken ct = default)
        => Ok(await _sender.Send(new GetTechnikaListQuery(aktivni), ct));

    [HttpPost("techniky")]
    public async Task<ActionResult<TechnikaDto>> CreateTechnika([FromBody] CreateTechnikaCommand cmd, CancellationToken ct)
        => Ok(await _sender.Send(cmd, ct));

    [HttpPut("techniky/{id:int}")]
    public async Task<ActionResult<TechnikaDto>> UpdateTechnika(int id, [FromBody] UpdateTechnikaCommand cmd, CancellationToken ct)
        => Ok(await _sender.Send(cmd with { Id = id }, ct));

    [HttpGet("urychlovace")]
    public async Task<ActionResult<IReadOnlyList<UrychlovacDto>>> GetUrychlovace(
        [FromQuery] bool? aktivni = null, CancellationToken ct = default)
        => Ok(await _sender.Send(new GetUrychlovacListQuery(aktivni), ct));

    [HttpPost("urychlovace")]
    public async Task<ActionResult<UrychlovacDto>> CreateUrychlovac([FromBody] CreateUrychlovacCommand cmd, CancellationToken ct)
        => Ok(await _sender.Send(cmd, ct));

    [HttpPut("urychlovace/{id:int}")]
    public async Task<ActionResult<UrychlovacDto>> UpdateUrychlovac(int id, [FromBody] UpdateUrychlovacCommand cmd, CancellationToken ct)
        => Ok(await _sender.Send(cmd with { Id = id }, ct));
}
