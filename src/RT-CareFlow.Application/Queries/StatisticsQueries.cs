using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

public record GetStatisticsQuery(
    DateOnly? ZahajeniOd = null,
    DateOnly? ZahajeniDo = null
) : IRequest<StatisticsDto>;
