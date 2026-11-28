using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

public sealed record GetLuDashboardQuery(DateOnly Date) : IRequest<LuDashboardDto>;
