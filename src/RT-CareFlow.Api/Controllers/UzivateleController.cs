using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// User administration — only for the Admin role: list all accounts (including inactive and administrators),
/// create doctors / physicists / administrators, edit and (de)activate them. Accounts are never deleted.
/// </summary>
[ApiController]
[Route("api/v1/uzivatele")]
[Authorize(Roles = "Admin")]
[ApiExplorerSettings(GroupName = "internal")]
public class UzivateleController : ControllerBase
{
    private readonly ISender _sender;
    public UzivateleController(ISender sender) => _sender = sender;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UzivatelDto>>> GetAll(CancellationToken ct)
        => Ok(await _sender.Send(new GetUzivatelListQuery(), ct));

    [HttpPost]
    public async Task<ActionResult<UzivatelDto>> Create([FromBody] CreateUzivatelCommand cmd, CancellationToken ct)
        => Ok(await _sender.Send(cmd, ct));

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UzivatelDto>> Update(int id, [FromBody] UpdateUzivatelCommand cmd, CancellationToken ct)
    {
        if (id != cmd.UzivatelId) return BadRequest();
        var ja = int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var uid) ? uid : (int?)null;
        return Ok(await _sender.Send(cmd with { ProvadiUzivatelId = ja }, ct));
    }
}
