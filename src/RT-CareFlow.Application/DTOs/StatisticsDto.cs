namespace RT_CareFlow.Application.DTOs;

/// <summary>One bar of a statistics chart.</summary>
/// <param name="Label">What is counted, for example the name of an accelerator or of a worker.</param>
/// <param name="Count">The number of courses or series.</param>
public record StatItem(string Label, int Count);

/// <summary>The workload statistics of the department. Every list is ordered from the highest count.</summary>
/// <param name="Pristroje">The number of active courses per accelerator.</param>
/// <param name="Lokality">The number of active courses per anatomical location.</param>
/// <param name="Fyzici">The number of series each physicist downloaded or planned.</param>
/// <param name="Lekari">The number of series each doctor contoured.</param>
public record StatisticsDto(
    IReadOnlyList<StatItem> Pristroje,
    IReadOnlyList<StatItem> Lokality,
    IReadOnlyList<StatItem> Fyzici,
    IReadOnlyList<StatItem> Lekari);

/// <summary>One row of the table of plans: the series of one worker split by irradiation technique.</summary>
/// <param name="Jmeno">The full name of the worker, or "Celkem" for the total row.</param>
/// <param name="TechnikyCounts">The number of series per technique name; a series counts once for every technique its courses use.</param>
/// <param name="Nevyplneno">The number of series that have no course with a technique.</param>
/// <param name="Celkem">The sum of all the counts of the row.</param>
public record PlanStatRow(
    string Jmeno,
    IReadOnlyDictionary<string, int> TechnikyCounts,
    int Nevyplneno,
    int Celkem);

/// <summary>The table of plans: workers in rows, irradiation techniques in columns.</summary>
/// <param name="Techniky">The names of the active techniques, which are the columns of the table.</param>
/// <param name="Rows">One row per worker, ordered by name.</param>
/// <param name="Total">The total row, or <c>null</c> when the table is empty.</param>
public record PlanStatisticsDto(
    IReadOnlyList<string> Techniky,
    IReadOnlyList<PlanStatRow> Rows,
    PlanStatRow? Total);
