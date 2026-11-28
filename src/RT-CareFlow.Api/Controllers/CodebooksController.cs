using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// Codebooks used when filling in series and courses: workers, anatomical locations, irradiation
/// techniques and accelerators.
/// </summary>
[ApiController]
[Route("api/v1/codebooks")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class CodebooksController : ControllerBase
{
    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="CodebooksController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public CodebooksController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>Returns the workers of the department, ordered by name.</summary>
    /// <param name="role">Only workers of this profession (<c>Lekar</c> or <c>Fyzik</c>).</param>
    /// <param name="aktivni">Only active (or only inactive) workers.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching workers.</returns>
    [HttpGet("uzivatele")]
    public async Task<ActionResult<IReadOnlyList<UzivatelDto>>> GetUzivatele(
        [FromQuery] UzivatelRole? role = null,
        [FromQuery] bool? aktivni = null,
        CancellationToken ct = default)
    {
        IReadOnlyList<UzivatelDto> result = await _sender.Send(new GetUzivatelListQuery(role, aktivni), ct);
        return Ok(result);
    }

    /// <summary>Returns the anatomical locations, ordered by name.</summary>
    /// <param name="aktivni">Only active (or only inactive) locations.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching locations.</returns>
    [HttpGet("lokality")]
    public async Task<ActionResult<IReadOnlyList<LokalitaDto>>> GetLokality(
        [FromQuery] bool? aktivni = null, CancellationToken ct = default) =>
        Ok(await _sender.Send(new GetLokalitaListQuery(aktivni), ct));

    /// <summary>Adds an anatomical location.</summary>
    /// <param name="cmd">The values of the new location.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved location.</returns>
    [HttpPost("lokality")]
    public async Task<ActionResult<LokalitaDto>> CreateLokalita([FromBody] CreateLokalitaCommand cmd, CancellationToken ct) =>
        Ok(await _sender.Send(cmd, ct));

    /// <summary>Changes an anatomical location.</summary>
    /// <param name="id">The identifier of the location; it overrides the identifier in the body.</param>
    /// <param name="cmd">The new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The location after the change; <c>404</c> when it does not exist.</returns>
    [HttpPut("lokality/{id:int}")]
    public async Task<ActionResult<LokalitaDto>> UpdateLokalita(int id, [FromBody] UpdateLokalitaCommand cmd, CancellationToken ct) =>
        Ok(await _sender.Send(cmd with { Id = id }, ct));

    /// <summary>Returns the irradiation techniques, ordered by name.</summary>
    /// <param name="aktivni">Only active (or only inactive) techniques.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching techniques.</returns>
    [HttpGet("techniky")]
    public async Task<ActionResult<IReadOnlyList<TechnikaDto>>> GetTechniky(
        [FromQuery] bool? aktivni = null, CancellationToken ct = default) =>
        Ok(await _sender.Send(new GetTechnikaListQuery(aktivni), ct));

    /// <summary>Adds an irradiation technique.</summary>
    /// <param name="cmd">The values of the new technique.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved technique.</returns>
    [HttpPost("techniky")]
    public async Task<ActionResult<TechnikaDto>> CreateTechnika([FromBody] CreateTechnikaCommand cmd, CancellationToken ct) =>
        Ok(await _sender.Send(cmd, ct));

    /// <summary>Changes an irradiation technique.</summary>
    /// <param name="id">The identifier of the technique; it overrides the identifier in the body.</param>
    /// <param name="cmd">The new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The technique after the change; <c>404</c> when it does not exist.</returns>
    [HttpPut("techniky/{id:int}")]
    public async Task<ActionResult<TechnikaDto>> UpdateTechnika(int id, [FromBody] UpdateTechnikaCommand cmd, CancellationToken ct) =>
        Ok(await _sender.Send(cmd with { Id = id }, ct));

    /// <summary>Returns the accelerators, ordered by name.</summary>
    /// <param name="aktivni">Only active (or only inactive) accelerators.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The matching accelerators.</returns>
    [HttpGet("urychlovace")]
    public async Task<ActionResult<IReadOnlyList<UrychlovacDto>>> GetUrychlovace(
        [FromQuery] bool? aktivni = null, CancellationToken ct = default) =>
        Ok(await _sender.Send(new GetUrychlovacListQuery(aktivni), ct));

    /// <summary>Adds an accelerator.</summary>
    /// <param name="cmd">The values of the new accelerator.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The saved accelerator.</returns>
    [HttpPost("urychlovace")]
    public async Task<ActionResult<UrychlovacDto>> CreateUrychlovac([FromBody] CreateUrychlovacCommand cmd, CancellationToken ct) =>
        Ok(await _sender.Send(cmd, ct));

    /// <summary>Changes an accelerator.</summary>
    /// <param name="id">The identifier of the accelerator; it overrides the identifier in the body.</param>
    /// <param name="cmd">The new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The accelerator after the change; <c>404</c> when it does not exist.</returns>
    [HttpPut("urychlovace/{id:int}")]
    public async Task<ActionResult<UrychlovacDto>> UpdateUrychlovac(int id, [FromBody] UpdateUrychlovacCommand cmd, CancellationToken ct) =>
        Ok(await _sender.Send(cmd with { Id = id }, ct));
}
