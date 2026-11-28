using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Queries;

/// <summary>
/// Earliest possible treatment start on each linac LU1–LU5 from <see cref="Od"/>, for a course of
/// <see cref="PocetFrakci"/> daily fractions (default: typical for the treatment type, learned from ARIA data).
/// With <see cref="SerieId"/> / <see cref="TechnikaId"/> only machines able to treat that patient/technique are
/// suitable (stereotaxy, children, TBI). Without them it is a plain overview (statistics).
/// </summary>
public record GetPristrojeDoporuceniQuery(
    DateOnly? Od = null,
    int? SerieId = null,
    int? TechnikaId = null,
    int? PocetFrakci = null
) : IRequest<PristrojeDoporuceniDto>;
