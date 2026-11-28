using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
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

    /// <summary>Initializes a new instance of the <see cref="UpdateSerieHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="notifications">Queues the notifications for the assigned workers.</param>
    public UpdateSerieHandler(IAppDbContext db, IWorkflowNotificationService notifications)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(notifications);

        _db = db;
        _notifications = notifications;
    }

    /// <summary>
    /// Replaces the values of the series. A notification is queued for every workflow step whose worker
    /// changed to somebody; clearing a worker notifies nobody.
    /// </summary>
    /// <param name="cmd">The identifier and the new values.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The detail of the series after the change.</returns>
    /// <exception cref="KeyNotFoundException">Thrown when the series does not exist.</exception>
    public async Task<SerieDetailDto> Handle(UpdateSerieCommand cmd, CancellationToken ct)
    {
        Serie series = await _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");

        bool downloaderChanged = series.StazeniUzivatelID != cmd.StazeniUzivatelId;
        bool contourerChanged = series.KonturaceUzivatelID != cmd.KonturaceUzivatelId;
        bool plannerChanged = series.PlanovaniUzivatelID != cmd.PlanovaniUzivatelId;

        series.Name = cmd.Name;
        series.CtSimDatum = cmd.CtSimDatum;
        series.StazeniUzivatelID = cmd.StazeniUzivatelId;
        series.StazenoDatumCas = cmd.StazenoDatumCas;
        series.KonturaceUzivatelID = cmd.KonturaceUzivatelId;
        series.KonturaceDatumCas = cmd.KonturaceDatumCas;
        series.ZahajeniDatum = cmd.ZahajeniDatum;
        series.ZakresleniDatum = cmd.ZakresleniDatum;
        series.PlanovaniUzivatelID = cmd.PlanovaniUzivatelId;
        series.PlanovaniDatumCas = cmd.PlanovaniDatumCas;
        series.Note = cmd.Note;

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
