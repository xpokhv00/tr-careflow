using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>Import rows, newest first. <paramref name="Stav"/> filters by status (e.g. "Prijato" = waiting for confirmation).</summary>
public record GetImportListQuery(
    string? Stav,
    int Page = 1,
    int PageSize = 50
) : IRequest<PagedResult<ImportZaznamDto>>;
