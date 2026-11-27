using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
        [FromQuery] bool? aktivni = null,
        CancellationToken ct = default)
    {
        var result = await _sender.Send(new GetLokalitaListQuery(aktivni), ct);
        return Ok(result);
    }

    [HttpGet("techniky")]
    public async Task<ActionResult<IReadOnlyList<TechnikaDto>>> GetTechniky(
        [FromQuery] bool? aktivni = null,
        CancellationToken ct = default)
    {
        var result = await _sender.Send(new GetTechnikaListQuery(aktivni), ct);
        return Ok(result);
    }

    [HttpGet("urychlovace")]
    public async Task<ActionResult<IReadOnlyList<UrychlovacDto>>> GetUrychlovace(
        [FromQuery] bool? aktivni = null,
        CancellationToken ct = default)
    {
        var result = await _sender.Send(new GetUrychlovacListQuery(aktivni), ct);
        return Ok(result);
    }
}
