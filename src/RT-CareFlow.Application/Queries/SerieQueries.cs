using MediatR;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.Queries;

public record GetSerieListQuery(
    int Page = 1,
    int PageSize = 25,
    string? Search = null,
    string? SortBy = null,
    bool SortDesc = false,
    bool? Archivovano = false,
    bool? Odstraneno = false,
    DateOnly? ZahajeniOd = null,
    DateOnly? ZahajeniDo = null,
    int? PlanovaniUzivatelId = null,
    int? StazeniUzivatelId = null,
    int? PacientId = null,
    bool KPlanovani = false,
    bool UrgentOvs = false,
    int? KonturaceUzivatelId = null,
    DateOnly? CtSimOd = null,
    DateOnly? CtSimDo = null,
    DateOnly? ZakresleniOd = null,
    DateOnly? ZakresleniDo = null
) : IRequest<PagedResult<SerieListItemDto>>;

public record GetSerieDetailQuery(int SerieId) : IRequest<SerieDetailDto?>;
