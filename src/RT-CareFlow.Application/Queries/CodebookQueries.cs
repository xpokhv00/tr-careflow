using MediatR;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.Queries;

/// <summary>Returns the workers of the department, ordered by name.</summary>
/// <param name="Role">Only workers of this profession; <c>null</c> returns both doctors and physicists.</param>
/// <param name="Aktivni">Only active (or only inactive) workers; <c>null</c> returns all.</param>
public record GetUzivatelListQuery(UzivatelRole? Role = null, bool? Aktivni = null) : IRequest<IReadOnlyList<UzivatelDto>>;

/// <summary>Returns the codebook of anatomical locations, ordered by name.</summary>
/// <param name="Aktivni">Only active (or only inactive) items; <c>null</c> returns all.</param>
public record GetLokalitaListQuery(bool? Aktivni = null) : IRequest<IReadOnlyList<LokalitaDto>>;

/// <summary>Returns the codebook of irradiation techniques, ordered by name.</summary>
/// <param name="Aktivni">Only active (or only inactive) items; <c>null</c> returns all.</param>
public record GetTechnikaListQuery(bool? Aktivni = null) : IRequest<IReadOnlyList<TechnikaDto>>;

/// <summary>Returns the codebook of accelerators, ordered by name.</summary>
/// <param name="Aktivni">Only active (or only inactive) items; <c>null</c> returns all.</param>
public record GetUrychlovacListQuery(bool? Aktivni = null) : IRequest<IReadOnlyList<UrychlovacDto>>;
