using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>
/// Returns the workload statistics: courses per accelerator and per location, series per physicist and per doctor.
/// Deleted series are left out.
/// </summary>
/// <param name="ZahajeniOd">The earliest treatment start date of the counted series.</param>
/// <param name="ZahajeniDo">The latest treatment start date of the counted series.</param>
public record GetStatisticsQuery(
    DateOnly? ZahajeniOd = null,
    DateOnly? ZahajeniDo = null) : IRequest<StatisticsDto>;

/// <summary>Whose plans the table of plans counts.</summary>
public enum PlanStatisticsTyp
{
    /// <summary>The physicists: a series counts for its planning physicist, or else for the one who downloaded it.</summary>
    Fyzici,

    /// <summary>The doctors: a series counts for its contouring doctor.</summary>
    Lekari,
}

/// <summary>
/// Returns the table of plans: for every physicist (or doctor) the number of series per irradiation technique.
/// </summary>
/// <param name="Od">The earliest treatment start date of the counted series.</param>
/// <param name="Do">The latest treatment start date of the counted series.</param>
/// <param name="Typ">Whose plans are counted.</param>
/// <example>
/// <code>
/// PlanStatisticsDto table = await sender.Send(
///     new GetPlanStatisticsQuery(new DateOnly(2026, 1, 1), new DateOnly(2026, 12, 31), PlanStatisticsTyp.Lekari), cancellationToken);
/// </code>
/// </example>
public record GetPlanStatisticsQuery(
    DateOnly? Od = null,
    DateOnly? Do = null,
    PlanStatisticsTyp Typ = PlanStatisticsTyp.Fyzici) : IRequest<PlanStatisticsDto>;
