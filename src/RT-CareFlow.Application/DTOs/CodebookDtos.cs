namespace RT_CareFlow.Application.DTOs;

public record LokalitaDto(int LokalitaID, string? ExternalID, string Name, string? Note, bool Aktivni);
public record TechnikaDto(int TechnikaID, string? ExternalID, string Name, string? Note, int? PlanningDays, bool Aktivni, bool RequiresVerification);
public record UrychlovacDto(int UrychlovacID, string? ExternalID, string Name, string? Note, bool Aktivni);
