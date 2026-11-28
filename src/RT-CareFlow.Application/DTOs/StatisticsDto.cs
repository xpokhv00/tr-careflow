namespace RT_CareFlow.Application.DTOs;

public record StatItem(string Label, int Count);

public record StatisticsDto(
    IReadOnlyList<StatItem> Pristroje,
    IReadOnlyList<StatItem> Lokality,
    IReadOnlyList<StatItem> Fyzici,
    IReadOnlyList<StatItem> Lekari
);
