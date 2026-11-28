using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

public record GetPacientListQuery(
    int Page = 1,
    int PageSize = 25,
    string? Search = null,
    int? PacientId = null
) : IRequest<PagedResult<PacientDto>>;

public record GetPacientDetailQuery(int PacientId) : IRequest<PacientDetailDto?>;
