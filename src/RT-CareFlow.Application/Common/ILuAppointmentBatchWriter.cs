using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Common;

/// <summary>Stores a validated batch of the appointment feed of the treatment machines.</summary>
/// <example>
/// <code>
/// (IReadOnlyList&lt;LuAppointmentUpdate&gt; updates, Dictionary&lt;string, string[]&gt; errors) =
///     LuAppointmentBatchValidator.Validate(payload);
/// if (errors.Count == 0)
/// {
///     await writer.UpsertAsync(updates, cancellationToken);
/// }
/// </code>
/// </example>
public interface ILuAppointmentBatchWriter
{
    /// <summary>
    /// Applies the batch in one transaction: an appointment that is not stored yet is added, a stored one
    /// gets the new status. Appointments that the batch does not mention stay as they are. A machine
    /// identifier that is not in the accelerator codebook is registered there as an inactive, unnamed machine.
    /// </summary>
    /// <param name="updates">The appointments of the batch, each key at most once.</param>
    /// <param name="cancellationToken">Token to cancel the operation.</param>
    /// <returns>A task that completes when the batch is saved.</returns>
    Task UpsertAsync(IReadOnlyList<LuAppointmentUpdate> updates, CancellationToken cancellationToken);
}
