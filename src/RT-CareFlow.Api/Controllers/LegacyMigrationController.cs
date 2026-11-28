using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// Takes the data of the legacy Access application over into this system and shows the history of such runs.
/// </summary>
[ApiController]
[Route("api/v1/legacy-migration/runs")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class LegacyMigrationController : ControllerBase
{
    private const long MaxUploadBytes = 200 * 1024 * 1024;

    private readonly ISender _sender;

    /// <summary>Initializes a new instance of the <see cref="LegacyMigrationController"/> class.</summary>
    /// <param name="sender">Sends commands and queries to their handlers.</param>
    public LegacyMigrationController(ISender sender)
    {
        ArgumentNullException.ThrowIfNull(sender);
        _sender = sender;
    }

    /// <summary>Returns the history of migration runs, newest first.</summary>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>The stored runs.</returns>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<LegacyMigrationRunDto>>> GetRuns(CancellationToken cancellationToken) =>
        Ok(await _sender.Send(new GetLegacyMigrationRunsQuery(), cancellationToken));

    /// <summary>
    /// Migrates legacy data from the uploaded files: either the Access database of the old application
    /// (one <c>.accdb</c> or <c>.mdb</c> file) or the SQL scripts exported from it (<c>.sql</c>, <c>.txt</c>).
    /// The migration can be repeated; records already taken over are not duplicated.
    /// </summary>
    /// <param name="files">The uploaded files (form field <c>files</c>).</param>
    /// <param name="dryRun">When <c>true</c>, nothing is saved and the response reports what would happen.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>The outcome of the run with counters and issues; a failed run has the status <c>Failed</c>.</returns>
    [HttpPost]
    [RequestSizeLimit(MaxUploadBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxUploadBytes)]
    public async Task<ActionResult<LegacyMigrationRunDto>> Run(
        [FromForm] List<IFormFile> files,
        [FromQuery] bool dryRun = false,
        CancellationToken cancellationToken = default)
    {
        var sources = new List<LegacySourceFile>();
        foreach (IFormFile file in files ?? [])
        {
            using var content = new MemoryStream();
            await file.CopyToAsync(content, cancellationToken);
            sources.Add(new LegacySourceFile(Path.GetFileName(file.FileName), content.ToArray()));
        }

        return Ok(await _sender.Send(new RunLegacyMigrationCommand(LegacyMigrationSource.Upload, sources, dryRun), cancellationToken));
    }
}
