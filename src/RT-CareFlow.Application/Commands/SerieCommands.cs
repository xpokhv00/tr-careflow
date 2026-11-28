using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

/// <summary>
/// Opens a new series for a patient. Workers assigned to the workflow steps are notified.
/// </summary>
/// <param name="PacientId">The identifier of the patient.</param>
/// <param name="Name">The name of the series, for example "C1".</param>
/// <param name="CtSimDatum">The date of the CT simulation.</param>
/// <param name="StazeniUzivatelId">The identifier of the physicist who downloaded the data.</param>
/// <param name="StazenoDatumCas">The time when the data were downloaded.</param>
/// <param name="KonturaceUzivatelId">The identifier of the doctor who contours the series.</param>
/// <param name="KonturaceDatumCas">The time of the contouring.</param>
/// <param name="ZahajeniDatum">The date when the treatment starts.</param>
/// <param name="ZakresleniDatum">The date when the contours were drawn.</param>
/// <param name="PlanovaniUzivatelId">The identifier of the physicist who plans the series.</param>
/// <param name="PlanovaniDatumCas">The time of the planning.</param>
/// <param name="Note">A free-text note.</param>
/// <example>
/// <code>
/// var command = new CreateSerieCommand(
///     patientId, "C1", CtSimDatum: new DateOnly(2026, 11, 30),
///     StazeniUzivatelId: null, StazenoDatumCas: null, KonturaceUzivatelId: null, KonturaceDatumCas: null,
///     ZahajeniDatum: new DateOnly(2026, 12, 14), ZakresleniDatum: null,
///     PlanovaniUzivatelId: null, PlanovaniDatumCas: null, Note: null);
/// SerieDetailDto series = await sender.Send(command, cancellationToken);
/// </code>
/// </example>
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
    string? Note) : IRequest<SerieDetailDto>;

/// <summary>
/// Changes a series, typically to record the next workflow step. Every value is replaced, so the caller
/// sends the whole series. A worker newly assigned to a step is notified.
/// </summary>
/// <param name="SerieId">The identifier of the series; the API takes it from the route.</param>
/// <param name="Name">The new name.</param>
/// <param name="CtSimDatum">The date of the CT simulation.</param>
/// <param name="StazeniUzivatelId">The identifier of the physicist who downloaded the data.</param>
/// <param name="StazenoDatumCas">The time when the data were downloaded.</param>
/// <param name="KonturaceUzivatelId">The identifier of the doctor who contours the series.</param>
/// <param name="KonturaceDatumCas">The time of the contouring.</param>
/// <param name="ZahajeniDatum">The date when the treatment starts.</param>
/// <param name="ZakresleniDatum">The date when the contours were drawn.</param>
/// <param name="PlanovaniUzivatelId">The identifier of the physicist who plans the series.</param>
/// <param name="PlanovaniDatumCas">The time of the planning.</param>
/// <param name="Note">The new note.</param>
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
    string? Note) : IRequest<SerieDetailDto>;

/// <summary>Moves a series to the archive, out of the daily work list.</summary>
/// <param name="SerieId">The identifier of the series.</param>
public record ArchiveSerieCommand(int SerieId) : IRequest;

/// <summary>Takes a series out of the archive, back to the daily work list.</summary>
/// <param name="SerieId">The identifier of the series.</param>
public record RestoreSerieCommand(int SerieId) : IRequest;
