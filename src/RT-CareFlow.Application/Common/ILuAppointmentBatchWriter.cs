using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Common;

public interface ILuAppointmentBatchWriter
{
    Task UpsertAsync(IReadOnlyList<LuAppointmentUpdate> updates, CancellationToken ct);
}
