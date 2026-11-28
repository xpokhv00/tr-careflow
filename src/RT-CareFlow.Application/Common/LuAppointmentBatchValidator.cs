using System.Globalization;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Common;

/// <summary>
/// Checks a batch of the appointment feed of the treatment machines and turns it into the appointments to
/// store. The batch is all or nothing: one invalid row makes the whole batch invalid.
/// </summary>
/// <example>
/// <code>
/// (IReadOnlyList&lt;LuAppointmentUpdate&gt; updates, Dictionary&lt;string, string[]&gt; errors) =
///     LuAppointmentBatchValidator.Validate(payload);
/// if (errors.Count != 0)
/// {
///     return ValidationProblem(new ValidationProblemDetails(errors));
/// }
/// </code>
/// </example>
public static class LuAppointmentBatchValidator
{
    private const string TimestampFormat = "yyyy-MM-dd'T'HH:mm:ss.FFFFFFFK";
    private const int MachineIdMaxLength = 50;

    /// <summary>Validates every row of the batch.</summary>
    /// <param name="payload">The rows as they were received; a row may be <c>null</c>.</param>
    /// <returns>
    /// <c>Updates</c>: the appointments of the valid rows, each appointment once (a repeated row with the
    /// same status is collapsed). <c>Errors</c>: the messages of the invalid rows keyed by the position
    /// of the row, for example <c>[2]</c>; empty when the batch is valid.
    /// </returns>
    /// <exception cref="ArgumentNullException">Thrown when <paramref name="payload"/> is <c>null</c>.</exception>
    public static (IReadOnlyList<LuAppointmentUpdate> Updates, Dictionary<string, string[]> Errors) Validate(
        IReadOnlyList<LuAppointmentPayload?> payload)
    {
        ArgumentNullException.ThrowIfNull(payload);

        var updates = new Dictionary<LuAppointmentKey, LuAppointmentUpdate>();
        var errors = new Dictionary<string, string[]>();

        for (int index = 0; index < payload.Count; index++)
        {
            LuAppointmentPayload? item = payload[index];
            string row = $"[{index}]";
            if (item is null)
            {
                errors[row] = ["An appointment object is required."];
                continue;
            }

            var rowErrors = new List<string>();
            if (!TryParseTimestamp(item.AppointmentDateTime, out DateTimeOffset timestamp))
            {
                rowErrors.Add("AppointmentDateTime must be an ISO 8601 timestamp with an explicit offset.");
            }

            if (!LuActivityCatalog.IsActivity(item.ActivityNameENU))
            {
                rowErrors.Add("ActivityNameENU is outside the LU activity codebook.");
            }

            if (item.DimPatientID is null or <= 0)
            {
                rowErrors.Add("DimPatientID must be a positive integer.");
            }

            if (!LuActivityCatalog.IsStatus(item.AppointmentStatus))
            {
                rowErrors.Add("AppointmentStatus must be Completed, In Progress, or Open.");
            }

            string? externalMachineId = item.MachineId?.Trim();
            if (externalMachineId is null or { Length: 0 or > MachineIdMaxLength })
            {
                rowErrors.Add("MachineId must contain an external machine ID of up to 50 characters.");
            }

            if (rowErrors.Count != 0)
            {
                errors[row] = [.. rowErrors];
                continue;
            }

            var key = new LuAppointmentKey(timestamp.UtcDateTime, item.ActivityNameENU!, item.DimPatientID!.Value, externalMachineId!);
            var update = new LuAppointmentUpdate(key, item.AppointmentStatus!);
            if (updates.TryGetValue(key, out LuAppointmentUpdate? previous) && !string.Equals(previous.Status, update.Status, StringComparison.Ordinal))
            {
                errors[row] = ["Conflicting statuses for the same appointment in this batch."];
            }
            else
            {
                updates[key] = update;
            }
        }

        return (updates.Values.ToArray(), errors);
    }

    /// <summary>
    /// Accepts only a full timestamp that says its offset (<c>Z</c> or <c>+hh:mm</c>): a time without
    /// an offset cannot be converted to UTC reliably.
    /// </summary>
    private static bool TryParseTimestamp(string? value, out DateTimeOffset timestamp)
    {
        timestamp = default;
        return value is { Length: >= 20 }
            && (value.EndsWith('Z') || value[^6] is '+' or '-')
            && DateTimeOffset.TryParseExact(value, TimestampFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out timestamp);
    }
}
