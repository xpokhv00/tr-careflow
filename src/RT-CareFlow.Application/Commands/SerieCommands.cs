using MediatR;
using RT_CareFlow.Application.DTOs;

namespace RT_CareFlow.Application.Commands;

/// <summary>
/// Opens a new series for a patient. Workers assigned to the workflow steps are notified.
/// Filling in the steps of the physicist needs the role of a physicist, filling in the stage of the
/// doctor the role of a doctor.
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
/// Changes a series. Every value is replaced, so the caller sends the whole series; the workflow stages
/// the caller does not edit are kept with the <c>Preserve…</c> flags. A worker newly assigned to a step is
/// notified. Changing the steps of the physicist needs the role of a physicist, changing the stage of
/// the doctor the role of a doctor.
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
    string? Note) : IRequest<SerieDetailDto>
{
    /// <summary>
    /// Gets a value indicating whether the download and planning steps stay as they are; their values in
    /// the command are then ignored. Use it when the caller does not edit the steps of the physicist.
    /// </summary>
    public bool PreserveFyzikStages { get; init; }

    /// <summary>
    /// Gets a value indicating whether the contouring and drawing stage stays as it is; its values in the
    /// command are then ignored. Use it when the caller does not edit the stage of the doctor.
    /// </summary>
    public bool PreserveZakresleni { get; init; }

    /// <summary>
    /// Gets a value indicating whether the treatment start stays as it is; <c>ZahajeniDatum</c> of the
    /// command is then ignored.
    /// </summary>
    public bool PreserveZahajeni { get; init; }
}

/// <summary>A stage of the series workflow that a worker records as done with one action.</summary>
public enum SerieWorkflowStage
{
    /// <summary>A physicist downloaded the data.</summary>
    Stazeni,

    /// <summary>A doctor contoured the series and drew the contours.</summary>
    Zakresleni,

    /// <summary>A physicist planned the series.</summary>
    Planovani,

    /// <summary>The treatment started.</summary>
    Zahajeni,
}

/// <summary>
/// Records a workflow stage of a series as done by a worker. Download, drawing and treatment start take
/// the current time and are recorded only once; planning takes the given time and can be recorded again.
/// </summary>
/// <param name="SerieId">The identifier of the series.</param>
/// <param name="Stage">The stage to record.</param>
/// <param name="UserId">The identifier of the worker who records the stage.</param>
/// <param name="PlannedAt">The time of the planning; used only by <see cref="SerieWorkflowStage.Planovani"/>.</param>
/// <example>
/// <code>
/// await sender.Send(
///     new RecordSerieWorkflowStageCommand(serieId, SerieWorkflowStage.Stazeni, userId, PlannedAt: null), cancellationToken);
/// </code>
/// </example>
public record RecordSerieWorkflowStageCommand(
    int SerieId,
    SerieWorkflowStage Stage,
    int UserId,
    DateTime? PlannedAt) : IRequest;

/// <summary>Moves a series to the archive, out of the daily work list.</summary>
/// <param name="SerieId">The identifier of the series.</param>
public record ArchiveSerieCommand(int SerieId) : IRequest;

/// <summary>Takes a series out of the archive, back to the daily work list.</summary>
/// <param name="SerieId">The identifier of the series.</param>
public record RestoreSerieCommand(int SerieId) : IRequest;
