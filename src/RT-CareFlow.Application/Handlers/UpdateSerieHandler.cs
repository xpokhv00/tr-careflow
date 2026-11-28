using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

/// <summary>Changes a series and notifies the workers newly assigned to its workflow steps.</summary>
public class UpdateSerieHandler : IRequestHandler<UpdateSerieCommand, SerieDetailDto>
{
    private readonly IAppDbContext _db;
    private readonly IWorkflowNotificationService _notifications;
    private readonly ICurrentUserService _currentUser;

    /// <summary>Initializes a new instance of the <see cref="UpdateSerieHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="notifications">Queues the notifications for the assigned workers.</param>
    /// <param name="currentUser">The signed-in user, whose role decides which workflow steps may be changed.</param>
    public UpdateSerieHandler(IAppDbContext db, IWorkflowNotificationService notifications, ICurrentUserService currentUser)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(notifications);
        ArgumentNullException.ThrowIfNull(currentUser);

        _db = db;
        _notifications = notifications;
        _currentUser = currentUser;
    }

    /// <summary>
    /// Replaces the values of the series, except for the workflow stages the command asks to preserve.
    /// A notification is queued for every workflow step whose worker changed to somebody; clearing a
    /// worker notifies nobody. A new treatment start date clears the record of who started the treatment.
    /// </summary>
    /// <param name="cmd">The identifier and the new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The detail of the series after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the series does not exist.</exception>
    /// <exception cref="ForbiddenException">
    /// Thrown when the command changes a workflow step that the role of the signed-in user may not record.
    /// </exception>
    public async Task<SerieDetailDto> Handle(UpdateSerieCommand cmd, CancellationToken ct)
    {
        Serie series = await _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");

        bool downloaderChanged = !cmd.PreserveFyzikStages && series.StazeniUzivatelID != cmd.StazeniUzivatelId;
        bool plannerChanged = !cmd.PreserveFyzikStages && series.PlanovaniUzivatelID != cmd.PlanovaniUzivatelId;
        bool contourerChanged = !cmd.PreserveZakresleni && series.KonturaceUzivatelID != cmd.KonturaceUzivatelId;

        SerieWorkflowPermissions.Demand(
            _currentUser,
            physicistStagesChanged: downloaderChanged || plannerChanged || (!cmd.PreserveFyzikStages
                && (series.StazenoDatumCas != cmd.StazenoDatumCas || series.PlanovaniDatumCas != cmd.PlanovaniDatumCas)),
            doctorStageChanged: contourerChanged || (!cmd.PreserveZakresleni
                && (series.KonturaceDatumCas != cmd.KonturaceDatumCas || series.ZakresleniDatum != cmd.ZakresleniDatum)));

        series.Name = cmd.Name;
        series.CtSimDatum = cmd.CtSimDatum;
        series.Note = cmd.Note;

        if (!cmd.PreserveZahajeni && series.ZahajeniDatum != cmd.ZahajeniDatum)
        {
            // A start date typed in by hand is no longer the start somebody recorded with the workflow action.
            series.ZahajeniDatum = cmd.ZahajeniDatum;
            series.ZahajeniUzivatelID = null;
            series.ZahajeniDatumCas = null;
        }

        if (!cmd.PreserveFyzikStages)
        {
            series.StazeniUzivatelID = cmd.StazeniUzivatelId;
            series.StazenoDatumCas = cmd.StazenoDatumCas;
            series.PlanovaniUzivatelID = cmd.PlanovaniUzivatelId;
            series.PlanovaniDatumCas = cmd.PlanovaniDatumCas;
        }

        if (!cmd.PreserveZakresleni)
        {
            series.KonturaceUzivatelID = cmd.KonturaceUzivatelId;
            series.KonturaceDatumCas = cmd.KonturaceDatumCas;
            series.ZakresleniDatum = cmd.ZakresleniDatum;
        }

        await _db.SaveChangesAsync(ct);

        var notifier = new WorkflowAssignmentNotifier(_db, _notifications);
        string birthNumber = series.Pacient.RodneCislo;
        if (downloaderChanged && cmd.StazeniUzivatelId.HasValue)
        {
            await notifier.NotifyAsync(
                WorkflowStepAction.Download, UzivatelRole.Fyzik, series, birthNumber, cmd.StazeniUzivatelId.Value, cmd.StazenoDatumCas, ct);
        }

        if (contourerChanged && cmd.KonturaceUzivatelId.HasValue)
        {
            await notifier.NotifyAsync(
                WorkflowStepAction.Contouring, UzivatelRole.Lekar, series, birthNumber, cmd.KonturaceUzivatelId.Value, cmd.KonturaceDatumCas, ct);
        }

        if (plannerChanged && cmd.PlanovaniUzivatelId.HasValue)
        {
            await notifier.NotifyAsync(
                WorkflowStepAction.Planning, UzivatelRole.Fyzik, series, birthNumber, cmd.PlanovaniUzivatelId.Value, cmd.PlanovaniDatumCas, ct);
        }

        Serie updated = await _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.ZahajeniUzivatel)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Include(s => s.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Lokalita)
            .Include(s => s.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Technika)
            .Include(s => s.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Urychlovac)
            .FirstAsync(s => s.SerieID == cmd.SerieId, ct);
        return SerieMapper.ToDetail(updated);
    }
}
