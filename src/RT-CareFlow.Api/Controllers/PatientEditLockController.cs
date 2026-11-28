using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/pacienti/{patientId:int}/edit-lock")]
[ApiExplorerSettings(GroupName = "internal")]
public class PatientEditLockController(PatientEditLocks locks) : ControllerBase
{
    [HttpPut("{token:guid}")]
    public async Task<IActionResult> Renew(int patientId, Guid token, [FromQuery] bool acquire, CancellationToken ct)
    {
        if (token == Guid.Empty) return BadRequest();
        await locks.RenewAsync(patientId, token, acquire, ct);
        return NoContent();
    }

    [HttpDelete("{token:guid}")]
    public async Task<IActionResult> Release(int patientId, Guid token, CancellationToken ct)
    {
        await locks.ReleaseAsync(patientId, token, ct);
        return NoContent();
    }
}
