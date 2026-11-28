using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// Operator side of the external patient import: review received records,
/// confirm (create patient/serie) or reject them, and look up the processing history.
/// </summary>
[ApiController]
[Route("api/v1/importy")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class ImportyController : ControllerBase
{
    private readonly ISender _sender;
    public ImportyController(ISender sender) => _sender = sender;

    /// <summary>
    /// Import records, newest first. stav = Prijato (waiting), Zpracovano, Duplicita, Zamitnuto, Chyba; empty = all.
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<ImportZaznamDto>>> GetList(
        [FromQuery] string? stav = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken ct = default)
        => Ok(await _sender.Send(new GetImportListQuery(stav, page, pageSize), ct));

    /// <summary>Confirms the selected records: creates patients and series according to the import rules.</summary>
    [HttpPost("zpracovat")]
    public async Task<ActionResult<IReadOnlyList<ImportZpracovaniVysledekDto>>> Zpracovat(
        [FromBody] ImportIdsRequest req, CancellationToken ct)
    {
        if (req.Ids is null || req.Ids.Count == 0) return BadRequest(new { error = "Nebyly vybrány žádné záznamy" });
        return Ok(await _sender.Send(new ZpracovatImportCommand(req.Ids), ct));
    }

    /// <summary>Rejects the selected records — nothing is created.</summary>
    [HttpPost("zamitnout")]
    public async Task<ActionResult<IReadOnlyList<ImportZpracovaniVysledekDto>>> Zamitnout(
        [FromBody] ImportIdsRequest req, CancellationToken ct)
    {
        if (req.Ids is null || req.Ids.Count == 0) return BadRequest(new { error = "Nebyly vybrány žádné záznamy" });
        return Ok(await _sender.Send(new ZamitnoutImportCommand(req.Ids), ct));
    }
}

public record ImportIdsRequest(List<int> Ids);
