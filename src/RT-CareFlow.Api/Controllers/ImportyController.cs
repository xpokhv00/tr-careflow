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
        [FromQuery] int? importDavkaId = null,
        CancellationToken ct = default)
        => Ok(await _sender.Send(new GetImportListQuery(stav, page, pageSize, importDavkaId), ct));

    /// <summary>History of received batches (CSV files and API requests) with their result and error.</summary>
    [HttpGet("davky")]
    public async Task<ActionResult<PagedResult<ImportDavkaDto>>> GetDavky(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken ct = default)
        => Ok(await _sender.Send(new GetImportDavkyQuery(page, pageSize), ct));

    /// <summary>Re-reads a failed CSV file on the next folder check (after its cause was resolved).</summary>
    [HttpPost("davky/{id:int}/znovu")]
    public async Task<ActionResult<ImportDavkaDto>> ZnovuNacist(int id, CancellationToken ct)
        => Ok(await _sender.Send(new ZnovuNacistDavkuCommand(id), ct));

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
