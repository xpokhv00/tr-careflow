using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

/// <summary>Adds a course to a series.</summary>
/// <param name="SerieId">The identifier of the series the course belongs to.</param>
/// <param name="Name">The name of the course, for example "C1.1".</param>
/// <param name="LokalitaId">The identifier of the irradiated anatomical location.</param>
/// <param name="TechnikaId">The identifier of the irradiation technique.</param>
/// <param name="UrychlovacId">The identifier of the accelerator.</param>
/// <param name="Naplanovano">Whether the plan of the course is finished.</param>
/// <param name="Overeno">Whether the plan of the course was verified.</param>
/// <param name="Note">A free-text note.</param>
/// <example>
/// <code>
/// KurzDto course = await sender.Send(
///     new CreateKurzCommand(serieId, "C1.1", LokalitaId: 3, TechnikaId: 2, UrychlovacId: 1, Naplanovano: false, Overeno: false, Note: null),
///     cancellationToken);
/// </code>
/// </example>
public record CreateKurzCommand(
    int SerieId,
    string Name,
    int? LokalitaId,
    int? TechnikaId,
    int? UrychlovacId,
    bool Naplanovano,
    bool Overeno,
    string? Note) : IRequest<KurzDto>;

/// <summary>Changes a course. Every value is replaced, so the caller sends the whole course.</summary>
/// <param name="KurzId">The identifier of the course.</param>
/// <param name="Name">The new name.</param>
/// <param name="LokalitaId">The identifier of the irradiated anatomical location.</param>
/// <param name="TechnikaId">The identifier of the irradiation technique.</param>
/// <param name="UrychlovacId">The identifier of the accelerator.</param>
/// <param name="Naplanovano">Whether the plan of the course is finished.</param>
/// <param name="Overeno">Whether the plan of the course was verified.</param>
/// <param name="Note">The new note.</param>
public record UpdateKurzCommand(
    int KurzId,
    string Name,
    int? LokalitaId,
    int? TechnikaId,
    int? UrychlovacId,
    bool Naplanovano,
    bool Overeno,
    string? Note) : IRequest<KurzDto>;

/// <summary>Deletes a course. The course is only marked as inactive, so it can be restored.</summary>
/// <param name="KurzId">The identifier of the course.</param>
public record DeleteKurzCommand(int KurzId) : IRequest;

/// <summary>Brings a deleted course back.</summary>
/// <param name="KurzId">The identifier of the course.</param>
public record RestoreKurzCommand(int KurzId) : IRequest;
