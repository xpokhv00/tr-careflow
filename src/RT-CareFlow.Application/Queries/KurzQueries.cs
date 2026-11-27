using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

public record GetKurzListQuery(int SerieId) : IRequest<IReadOnlyList<KurzDto>>;
public record GetKurzDetailQuery(int KurzId) : IRequest<KurzDto?>;
