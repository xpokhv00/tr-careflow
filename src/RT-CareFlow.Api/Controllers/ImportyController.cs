using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// Operator side of the external patient import: review received records,
/// confirm (create patient/series) or reject them, and look up the processing history.
/// </summary>
[ApiController]
[Route("api/v1/importy")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class ImportyController : ControllerBase
{
    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="ImportyController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public ImportyController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>
    /// Import records, newest first. stav = Prijato (waiting), Zpracovano, Duplicita, Zamitnuto, Chyba; empty = all.
    /// </summary>
    /// <param name="stav">Only records in this state.</param>
    /// <param name="page">The page number, starting at 1.</param>
    /// <param name="pageSize">The number of records on a page; at most 500.</param>
    /// <param name="importDavkaId">Only records that arrived in this batch.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>One page of import records.</returns>
    [HttpGet]
    public async Task<ActionResult<PagedResult<ImportZaznamDto>>> GetList(
        [FromQuery] ImportStav? stav = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        [FromQuery] int? importDavkaId = null,
        CancellationToken ct = default) =>
        Ok(await _sender.Send(new GetImportListQuery(stav, page, pageSize, importDavkaId), ct));

    /// <summary>History of received batches (CSV files and API requests) with their result and error.</summary>
    /// <param name="page">The page number, starting at 1.</param>
    /// <param name="pageSize">The number of batches on a page; at most 500.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>One page of batches, newest first.</returns>
    [HttpGet("davky")]
    public async Task<ActionResult<PagedResult<ImportDavkaDto>>> GetDavky(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken ct = default) =>
        Ok(await _sender.Send(new GetImportDavkyQuery(page, pageSize), ct));

    /// <summary>Re-reads a failed CSV file on the next folder check (after its cause was resolved).</summary>
    /// <param name="id">The identifier of the batch.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The batch after the change; <c>404</c> when it does not exist.</returns>
    [HttpPost("davky/{id:int}/znovu")]
    public async Task<ActionResult<ImportDavkaDto>> ZnovuNacist(int id, CancellationToken ct) =>
        Ok(await _sender.Send(new ZnovuNacistDavkuCommand(id), ct));

    /// <summary>Confirms the selected records: creates patients and series according to the import rules.</summary>
    /// <param name="req">The identifiers of the selected records.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The outcome of every selected record; <c>400</c> when no record was selected.</returns>
    [HttpPost("zpracovat")]
    public async Task<ActionResult<IReadOnlyList<ImportZpracovaniVysledekDto>>> Zpracovat(
        [FromBody] ImportIdsRequest req, CancellationToken ct)
    {
        if (req.Ids is null || req.Ids.Count == 0)
        {
            return BadRequest(new { error = "Nebyly vybrány žádné záznamy" });
        }

        return Ok(await _sender.Send(new ZpracovatImportCommand(req.Ids), ct));
    }

    /// <summary>Rejects the selected records — nothing is created.</summary>
    /// <param name="req">The identifiers of the selected records.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The outcome of every selected record; <c>400</c> when no record was selected.</returns>
    [HttpPost("zamitnout")]
    public async Task<ActionResult<IReadOnlyList<ImportZpracovaniVysledekDto>>> Zamitnout(
        [FromBody] ImportIdsRequest req, CancellationToken ct)
    {
        if (req.Ids is null || req.Ids.Count == 0)
        {
            return BadRequest(new { error = "Nebyly vybrány žádné záznamy" });
        }

        return Ok(await _sender.Send(new ZamitnoutImportCommand(req.Ids), ct));
    }
}

/// <summary>The body of the requests that confirm or reject import records.</summary>
/// <param name="Ids">The identifiers of the selected import records.</param>
public record ImportIdsRequest(List<int> Ids);
