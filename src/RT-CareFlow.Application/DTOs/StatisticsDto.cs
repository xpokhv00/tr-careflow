namespace RT_CareFlow.Application.DTOs;

public record StatItem(string Label, int Count);

public record StatisticsDto(
    IReadOnlyList<StatItem> Pristroje,
    IReadOnlyList<StatItem> Lokality,
    IReadOnlyList<StatItem> Fyzici,
    IReadOnlyList<StatItem> Lekari
);

public record PlanStatRow(
    string Jmeno,
    IReadOnlyDictionary<string, int> TechnikyCounts,
    int Nevyplneno,
    int Celkem
);

public record PlanStatisticsDto(
    IReadOnlyList<string> Techniky,
    IReadOnlyList<PlanStatRow> Rows,
    PlanStatRow? Total
);
