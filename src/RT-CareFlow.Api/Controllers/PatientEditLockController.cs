using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Api.Controllers;

/// <summary>
/// The edit lock of a patient. A client takes the lock before it lets a user edit the patient or one of
/// the patient's series and courses, renews it while the editing goes on (the lock expires 90 seconds after
/// the last renewal) and releases it at the end. While the lock is held, the client sends its token in
/// the header <c>X-Patient-Edit-Token</c> of every request that changes the patient; requests of anybody
/// else that would change the patient are refused with <c>423</c>.
/// </summary>
[ApiController]
[Authorize]
[Route("api/v1/pacienti/{patientId:int}/edit-lock")]
[ApiExplorerSettings(GroupName = "internal")]
public class PatientEditLockController : ControllerBase
{
    private readonly PatientEditLocks _locks;

    /// <summary>Initializes a new instance of the <see cref="PatientEditLockController"/> class.</summary>
    /// <param name="locks">The edit locks of patients.</param>
    public PatientEditLockController(PatientEditLocks locks)
    {
        ArgumentNullException.ThrowIfNull(locks);
        _locks = locks;
    }

    /// <summary>Takes the edit lock of a patient, or keeps the lock the caller holds alive.</summary>
    /// <param name="patientId">The identifier of the patient.</param>
    /// <param name="token">The token of the lock: a GUID chosen by the client, the same in every call for one editing.</param>
    /// <param name="acquire">
    /// <c>true</c> to take the lock when the patient is free; <c>false</c> (the default) only prolongs a lock that is still alive.
    /// </param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>
    /// <c>204</c> when the caller holds the lock; <c>400</c> for an empty token; <c>403</c> when the user
    /// cannot be identified; <c>404</c> when the patient does not exist; <c>423</c> when somebody else is
    /// editing the patient, or the lock expired and <paramref name="acquire"/> is not set.
    /// </returns>
    [HttpPut("{token:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Renew(int patientId, Guid token, [FromQuery] bool acquire, CancellationToken ct)
    {
        if (token == Guid.Empty)
        {
            return BadRequest();
        }

        await _locks.RenewAsync(patientId, token, acquire, ct);
        return NoContent();
    }

    /// <summary>Releases the edit lock of a patient. A lock the caller does not hold is left alone.</summary>
    /// <param name="patientId">The identifier of the patient.</param>
    /// <param name="token">The token of the lock.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns><c>204</c>, whether a lock was released or not.</returns>
    [HttpDelete("{token:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Release(int patientId, Guid token, CancellationToken ct)
    {
        await _locks.ReleaseAsync(patientId, token, ct);
        return NoContent();
    }
}
