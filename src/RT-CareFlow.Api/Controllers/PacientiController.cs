using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>The patients of the department.</summary>
[ApiController]
[Route("api/v1/pacienti")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class PacientiController : ControllerBase
{
    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="PacientiController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public PacientiController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>Returns one page of patients, ordered by name.</summary>
    /// <param name="page">The page number, starting at 1.</param>
    /// <param name="pageSize">The number of patients on a page.</param>
    /// <param name="search">Text looked up in the surname, the first name and the birth number.</param>
    /// <param name="pacientId">Only this patient; when set, <paramref name="search"/> is ignored.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The patients of the page and the number of all matching patients.</returns>
    [HttpGet]
    public async Task<ActionResult<PagedResult<PacientDto>>> GetList(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? search = null,
        [FromQuery] int? pacientId = null,
        CancellationToken ct = default)
    {
        PagedResult<PacientDto> result = await _sender.Send(new GetPacientListQuery(page, pageSize, search, pacientId), ct);
        return Ok(result);
    }

    /// <summary>Returns one patient with the series that are not deleted.</summary>
    /// <param name="id">The identifier of the patient.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The patient; <c>404</c> when the patient does not exist.</returns>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PacientDetailDto>> GetDetail(int id, CancellationToken ct)
    {
        PacientDetailDto? result = await _sender.Send(new GetPacientDetailQuery(id), ct);
        if (result is null)
        {
            return NotFound();
        }

        return Ok(result);
    }

    /// <summary>Registers a new patient.</summary>
    /// <param name="cmd">The birth number and the name of the patient.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>201</c> with the saved patient; <c>400</c> when the values are not valid.</returns>
    [HttpPost]
    [ProducesResponseType(typeof(PacientDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<PacientDto>> Create([FromBody] CreatePacientCommand cmd, CancellationToken ct)
    {
        PacientDto result = await _sender.Send(cmd, ct);
        return CreatedAtAction(nameof(GetDetail), new { id = result.PacientID }, result);
    }

    /// <summary>Corrects the name of a patient.</summary>
    /// <param name="id">The identifier of the patient; it has to match the one in the body.</param>
    /// <param name="cmd">The new name.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The patient after the change; <c>400</c> when the identifiers do not match; <c>404</c> when the patient does not exist.</returns>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PacientDto>> Update(int id, [FromBody] UpdatePacientCommand cmd, CancellationToken ct)
    {
        if (id != cmd.PacientId)
        {
            return BadRequest();
        }

        PacientDto result = await _sender.Send(cmd, ct);
        return Ok(result);
    }

    /// <summary>Deletes a patient from the daily work: every series of the patient is marked as deleted.</summary>
    /// <param name="id">The identifier of the patient.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>204</c>, also when the patient does not exist.</returns>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await _sender.Send(new DeletePacientCommand(id), ct);
        return NoContent();
    }
}
