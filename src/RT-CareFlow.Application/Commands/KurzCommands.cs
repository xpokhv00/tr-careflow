using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

public record CreateKurzCommand(
    int SerieId,
    string Name,
    int? LokalitaId,
    int? TechnikaId,
    int? UrychlovacId,
    bool Naplanovano,
    bool Overeno,
    string? Note,
    /// <summary>Prescribed number of fractions (treatment days); null = not decided yet.</summary>
    int? PocetFrakci = null
) : IRequest<KurzDto>;

public record UpdateKurzCommand(
    int KurzId,
    string Name,
    int? LokalitaId,
    int? TechnikaId,
    int? UrychlovacId,
    bool Naplanovano,
    bool Overeno,
    string? Note,
    /// <summary>Prescribed number of fractions (treatment days); null = not decided yet.</summary>
    int? PocetFrakci = null
) : IRequest<KurzDto>;

public record DeleteKurzCommand(int KurzId) : IRequest;
public record RestoreKurzCommand(int KurzId) : IRequest;
