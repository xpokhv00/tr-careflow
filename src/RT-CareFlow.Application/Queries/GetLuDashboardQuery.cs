using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>Asks for the dashboard of the treatment machines for one day.</summary>
/// <param name="Date">The selected day, a calendar day in the Europe/Prague time zone.</param>
/// <example>
/// <code>
/// LuDashboardDto dashboard = await sender.Send(new GetLuDashboardQuery(new DateOnly(2026, 11, 10)), cancellationToken);
/// </code>
/// </example>
public sealed record GetLuDashboardQuery(DateOnly Date) : IRequest<LuDashboardDto>;
