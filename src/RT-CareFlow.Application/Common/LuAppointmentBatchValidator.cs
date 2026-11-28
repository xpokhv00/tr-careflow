using System.Globalization;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Common;

public static class LuAppointmentBatchValidator
{
    public static (IReadOnlyList<LuAppointmentUpdate> Updates, Dictionary<string, string[]> Errors)
        Validate(IReadOnlyList<LuAppointmentPayload?> payload)
    {
        var updates = new Dictionary<LuAppointmentKey, LuAppointmentUpdate>();
        var errors = new Dictionary<string, string[]>();

        for (var i = 0; i < payload.Count; i++)
        {
            var item = payload[i];
            var row = $"[{i}]";
            if (item is null)
            {
                errors[row] = ["An appointment object is required."];
                continue;
            }

            var rowErrors = new List<string>();
            if (!TryParseTimestamp(item.AppointmentDateTime, out var timestamp))
                rowErrors.Add("AppointmentDateTime must be an ISO 8601 timestamp with an explicit offset.");
            if (!LuActivityCatalog.IsActivity(item.ActivityNameENU))
                rowErrors.Add("ActivityNameENU is outside the LU activity codebook.");
            if (item.DimPatientID is null or <= 0)
                rowErrors.Add("DimPatientID must be a positive integer.");
            if (!LuActivityCatalog.IsStatus(item.AppointmentStatus))
                rowErrors.Add("AppointmentStatus must be Completed, In Progress, or Open.");
            var externalMachineId = item.MachineId?.Trim();
            if (externalMachineId is null or { Length: 0 or > 50 })
                rowErrors.Add("MachineId must contain an external machine ID of up to 50 characters.");

            if (rowErrors.Count != 0)
            {
                errors[row] = rowErrors.ToArray();
                continue;
            }

            var key = new LuAppointmentKey(timestamp.UtcDateTime, item.ActivityNameENU!,
                item.DimPatientID!.Value, externalMachineId!);
            var update = new LuAppointmentUpdate(key, item.AppointmentStatus!);
            if (updates.TryGetValue(key, out var previous) && previous.Status != update.Status)
                errors[row] = ["Conflicting statuses for the same appointment in this batch."];
            else
                updates[key] = update;
        }

        return (updates.Values.ToArray(), errors);
    }

    private static bool TryParseTimestamp(string? value, out DateTimeOffset timestamp)
    {
        timestamp = default;
        return value is { Length: >= 20 } &&
            (value.EndsWith('Z') || value[^6] is '+' or '-') &&
            DateTimeOffset.TryParseExact(value, "yyyy-MM-dd'T'HH:mm:ss.FFFFFFFK",
                CultureInfo.InvariantCulture, DateTimeStyles.None, out timestamp);
    }
}
