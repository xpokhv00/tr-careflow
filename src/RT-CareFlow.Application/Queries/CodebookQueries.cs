using MediatR;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Enums;

namespace RT_CareFlow.Application.Queries;

public record GetUzivatelListQuery(UzivatelRole? Role = null, bool? Aktivni = null) : IRequest<IReadOnlyList<UzivatelDto>>;
public record GetLokalitaListQuery(bool? Aktivni = null) : IRequest<IReadOnlyList<LokalitaDto>>;
public record GetTechnikaListQuery(bool? Aktivni = null) : IRequest<IReadOnlyList<TechnikaDto>>;
public record GetUrychlovacListQuery(bool? Aktivni = null) : IRequest<IReadOnlyList<UrychlovacDto>>;
