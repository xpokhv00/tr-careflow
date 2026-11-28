using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

public record CreateUrychlovacCommand(string Name, string? Note, bool Aktivni) : IRequest<UrychlovacDto>;
public record UpdateUrychlovacCommand(int Id, string Name, string? Note, bool Aktivni) : IRequest<UrychlovacDto>;

public record CreateTechnikaCommand(string Name, string? Note, int? PlanningDays, bool Aktivni, bool RequiresVerification) : IRequest<TechnikaDto>;
public record UpdateTechnikaCommand(int Id, string Name, string? Note, int? PlanningDays, bool Aktivni, bool RequiresVerification) : IRequest<TechnikaDto>;

public record CreateLokalitaCommand(string Name, string? Note, bool Aktivni) : IRequest<LokalitaDto>;
public record UpdateLokalitaCommand(int Id, string Name, string? Note, bool Aktivni) : IRequest<LokalitaDto>;
