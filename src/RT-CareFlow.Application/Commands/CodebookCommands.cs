using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

/// <summary>Adds an accelerator to the codebook.</summary>
/// <param name="Name">The name of the accelerator, for example "LU1".</param>
/// <param name="Note">A free-text note.</param>
/// <param name="Aktivni">Whether the accelerator is offered for new courses.</param>
public record CreateUrychlovacCommand(string Name, string? Note, bool Aktivni) : IRequest<UrychlovacDto>;

/// <summary>Changes an accelerator in the codebook.</summary>
/// <param name="Id">The identifier of the accelerator; the API takes it from the route.</param>
/// <param name="Name">The new name.</param>
/// <param name="Note">The new note.</param>
/// <param name="Aktivni">Whether the accelerator is offered for new courses.</param>
public record UpdateUrychlovacCommand(int Id, string Name, string? Note, bool Aktivni) : IRequest<UrychlovacDto>;

/// <summary>Adds an irradiation technique to the codebook.</summary>
/// <param name="Name">The name of the technique.</param>
/// <param name="Note">A free-text note.</param>
/// <param name="PlanningDays">The number of days that planning with the technique usually takes.</param>
/// <param name="Aktivni">Whether the technique is offered for new courses.</param>
/// <param name="RequiresVerification">Whether a plan made with the technique has to be verified.</param>
public record CreateTechnikaCommand(string Name, string? Note, int? PlanningDays, bool Aktivni, bool RequiresVerification) : IRequest<TechnikaDto>;

/// <summary>Changes an irradiation technique in the codebook.</summary>
/// <param name="Id">The identifier of the technique; the API takes it from the route.</param>
/// <param name="Name">The new name.</param>
/// <param name="Note">The new note.</param>
/// <param name="PlanningDays">The number of days that planning with the technique usually takes.</param>
/// <param name="Aktivni">Whether the technique is offered for new courses.</param>
/// <param name="RequiresVerification">Whether a plan made with the technique has to be verified.</param>
public record UpdateTechnikaCommand(int Id, string Name, string? Note, int? PlanningDays, bool Aktivni, bool RequiresVerification) : IRequest<TechnikaDto>;

/// <summary>Adds an anatomical location to the codebook.</summary>
/// <param name="Name">The name of the location.</param>
/// <param name="Note">A free-text note.</param>
/// <param name="Aktivni">Whether the location is offered for new courses.</param>
public record CreateLokalitaCommand(string Name, string? Note, bool Aktivni) : IRequest<LokalitaDto>;

/// <summary>Changes an anatomical location in the codebook.</summary>
/// <param name="Id">The identifier of the location; the API takes it from the route.</param>
/// <param name="Name">The new name.</param>
/// <param name="Note">The new note.</param>
/// <param name="Aktivni">Whether the location is offered for new courses.</param>
public record UpdateLokalitaCommand(int Id, string Name, string? Note, bool Aktivni) : IRequest<LokalitaDto>;
