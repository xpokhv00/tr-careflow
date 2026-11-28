namespace RT_CareFlow.Application.DTOs;

/// <summary>An anatomical location from the codebook.</summary>
/// <param name="LokalitaID">The identifier of the location.</param>
/// <param name="ExternalID">The identifier of the location in an external system.</param>
/// <param name="Name">The name of the location.</param>
/// <param name="Note">A free-text note.</param>
/// <param name="Aktivni">Whether the location is offered for new courses.</param>
public record LokalitaDto(int LokalitaID, string? ExternalID, string Name, string? Note, bool Aktivni);

/// <summary>An irradiation technique from the codebook.</summary>
/// <param name="TechnikaID">The identifier of the technique.</param>
/// <param name="ExternalID">The identifier of the technique in an external system.</param>
/// <param name="Name">The name of the technique.</param>
/// <param name="Note">A free-text note.</param>
/// <param name="PlanningDays">The number of days that planning with the technique usually takes.</param>
/// <param name="Aktivni">Whether the technique is offered for new courses.</param>
/// <param name="RequiresVerification">Whether a plan made with the technique has to be verified.</param>
public record TechnikaDto(int TechnikaID, string? ExternalID, string Name, string? Note, int? PlanningDays, bool Aktivni, bool RequiresVerification);

/// <summary>An accelerator from the codebook.</summary>
/// <param name="UrychlovacID">The identifier of the accelerator.</param>
/// <param name="ExternalID">The identifier of the accelerator in an external system.</param>
/// <param name="Name">The name of the accelerator.</param>
/// <param name="Note">A free-text note.</param>
/// <param name="Aktivni">Whether the accelerator is offered for new courses.</param>
public record UrychlovacDto(int UrychlovacID, string? ExternalID, string Name, string? Note, bool Aktivni);
