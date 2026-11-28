using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

public record CreateSerieCommand(
    int PacientId,
    string Name,
    DateOnly? CtSimDatum,
    int? StazeniUzivatelId,
    DateTime? StazenoDatumCas,
    int? KonturaceUzivatelId,
    DateTime? KonturaceDatumCas,
    DateOnly? ZahajeniDatum,
    DateOnly? ZakresleniDatum,
    int? PlanovaniUzivatelId,
    DateTime? PlanovaniDatumCas,
    string? Note
) : IRequest<SerieDetailDto>;

public record UpdateSerieCommand(
    int SerieId,
    string Name,
    DateOnly? CtSimDatum,
    int? StazeniUzivatelId,
    DateTime? StazenoDatumCas,
    int? KonturaceUzivatelId,
    DateTime? KonturaceDatumCas,
    DateOnly? ZahajeniDatum,
    DateOnly? ZakresleniDatum,
    int? PlanovaniUzivatelId,
    DateTime? PlanovaniDatumCas,
    string? Note
) : IRequest<SerieDetailDto>
{
    public bool PreserveFyzikStages { get; init; }
    public bool PreserveZakresleni { get; init; }
    public bool PreserveZahajeni { get; init; }
}

public enum SerieWorkflowStage { Stazeni, Zakresleni, Planovani, Zahajeni }

public record RecordSerieWorkflowStageCommand(
    int SerieId, SerieWorkflowStage Stage, int UserId, DateTime? PlannedAt
) : IRequest;

public record ArchiveSerieCommand(int SerieId) : IRequest;
public record RestoreSerieCommand(int SerieId) : IRequest;
