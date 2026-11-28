using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>
/// Import rows, newest first. <paramref name="Stav"/> filters by status (e.g. "Prijato" = waiting for confirmation),
/// <paramref name="ImportDavkaId"/> by the batch they arrived in.
/// </summary>
public record GetImportListQuery(
    string? Stav,
    int Page = 1,
    int PageSize = 50,
    int? ImportDavkaId = null
) : IRequest<PagedResult<ImportZaznamDto>>;

/// <summary>History of received batches (CSV files and API requests), newest first.</summary>
public record GetImportDavkyQuery(
    int Page = 1,
    int PageSize = 50
) : IRequest<PagedResult<ImportDavkaDto>>;
