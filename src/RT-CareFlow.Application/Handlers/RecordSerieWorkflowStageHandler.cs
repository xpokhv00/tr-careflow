using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Records one stage of the series workflow as done by the signed-in worker.</summary>
public class RecordSerieWorkflowStageHandler : IRequestHandler<RecordSerieWorkflowStageCommand>
{
    // The workflow times are the wall-clock times of the hospital, the same as the times the workers type in.
    private static readonly TimeZoneInfo s_prague = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");

    private readonly IAppDbContext _db;
    private readonly ICurrentUserService _currentUser;
    private readonly TimeProvider _clock;

    /// <summary>Initializes a new instance of the <see cref="RecordSerieWorkflowStageHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="currentUser">The signed-in user, whose role decides which stages may be recorded.</param>
    /// <param name="clock">Source of the current time.</param>
    public RecordSerieWorkflowStageHandler(IAppDbContext db, ICurrentUserService currentUser, TimeProvider clock)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(currentUser);
        ArgumentNullException.ThrowIfNull(clock);

        _db = db;
        _currentUser = currentUser;
        _clock = clock;
    }

    /// <summary>
    /// Stamps the stage with the worker and the time. Download, drawing of the contours and treatment
    /// start get the current time in the Europe/Prague time zone and are recorded only once: recording a
    /// finished stage again changes nothing. Planning gets the time given in the command and replaces
    /// the planning recorded before.
    /// </summary>
    /// <param name="cmd">The series, the stage and the worker.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>A task that completes when the stage is saved.</returns>
    /// <exception cref="ForbiddenException">
    /// Thrown when the role of the signed-in user may not record the stage (download and planning need a
    /// physicist, drawing needs a doctor), or when the series is archived or deleted.
    /// </exception>
    /// <exception cref="KeyNotFoundException">Thrown when the series does not exist.</exception>
    public async Task Handle(RecordSerieWorkflowStageCommand cmd, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(cmd);

        SerieWorkflowPermissions.Demand(
            _currentUser,
            physicistStagesChanged: cmd.Stage is SerieWorkflowStage.Stazeni or SerieWorkflowStage.Planovani,
            doctorStageChanged: cmd.Stage == SerieWorkflowStage.Zakresleni);

        Serie series = await _db.Serie.FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");
        if (series.Archivovano || series.Odstraneno)
        {
            throw new ForbiddenException("Workflow archivované nebo odstraněné série nelze měnit.");
        }

        DateTime now = TimeZoneInfo.ConvertTimeFromUtc(_clock.GetUtcNow().UtcDateTime, s_prague);
        switch (cmd.Stage)
        {
            case SerieWorkflowStage.Stazeni when !series.StazeniUzivatelID.HasValue || !series.StazenoDatumCas.HasValue:
                series.StazeniUzivatelID = cmd.UserId;
                series.StazenoDatumCas = now;
                break;
            case SerieWorkflowStage.Zakresleni when !series.EffectiveZakresleniDatum.HasValue:
                series.KonturaceUzivatelID = cmd.UserId;
                series.KonturaceDatumCas = now;
                series.ZakresleniDatum = DateOnly.FromDateTime(now);
                break;
            case SerieWorkflowStage.Planovani:
                series.PlanovaniUzivatelID = cmd.UserId;
                series.PlanovaniDatumCas = cmd.PlannedAt;
                break;
            case SerieWorkflowStage.Zahajeni when !series.ZahajeniDatum.HasValue:
                series.ZahajeniUzivatelID = cmd.UserId;
                series.ZahajeniDatumCas = now;
                series.ZahajeniDatum = DateOnly.FromDateTime(now);
                break;
            default:
                // The stage is already recorded; the first record stays.
                return;
        }

        await _db.SaveChangesAsync(ct);
    }
}
