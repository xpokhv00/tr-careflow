using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Controllers;

/// <summary>Read-only archive of finished (archived) series with their courses — like the old Access "Archiv pacientů".</summary>
[ApiController]
[Route("api/v1/archiv")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class ArchivController : ControllerBase
{
    private readonly ISender _sender;
    public ArchivController(ISender sender) => _sender = sender;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ArchivSerieDto>>> Get(CancellationToken ct)
        => Ok(await _sender.Send(new GetArchivQuery(), ct));
}
