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

/// <summary>Opens a new series for a patient and notifies the workers assigned to its workflow steps.</summary>
public class CreateSerieHandler : IRequestHandler<CreateSerieCommand, SerieDetailDto>
{
    private readonly IAppDbContext _db;
    private readonly IWorkflowNotificationService _notifications;
    private readonly ICurrentUserService _currentUser;

    /// <summary>Initializes a new instance of the <see cref="CreateSerieHandler"/> class.</summary>
    /// <param name="db">The database context.</param>
    /// <param name="notifications">Queues the notifications for the assigned workers.</param>
    /// <param name="currentUser">The signed-in user, whose role decides which workflow steps may be filled in.</param>
    public CreateSerieHandler(IAppDbContext db, IWorkflowNotificationService notifications, ICurrentUserService currentUser)
    {
        ArgumentNullException.ThrowIfNull(db);
        ArgumentNullException.ThrowIfNull(notifications);
        ArgumentNullException.ThrowIfNull(currentUser);

        _db = db;
        _notifications = notifications;
        _currentUser = currentUser;
    }

    /// <summary>Saves the series, queues one notification per assigned worker and returns the saved series.</summary>
    /// <param name="cmd">The values of the new series.</param>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The detail of the saved series.</returns>
    /// <exception cref="ForbiddenException">
    /// Thrown when the command fills in a workflow step that the role of the signed-in user may not record.
    /// </exception>
    /// <exception cref="KeyNotFoundException">Thrown when the patient does not exist.</exception>
    public async Task<SerieDetailDto> Handle(CreateSerieCommand cmd, CancellationToken ct)
    {
        SerieWorkflowPermissions.Demand(
            _currentUser,
            physicistStagesChanged: cmd.StazeniUzivatelId.HasValue || cmd.StazenoDatumCas.HasValue
                || cmd.PlanovaniUzivatelId.HasValue || cmd.PlanovaniDatumCas.HasValue,
            doctorStageChanged: cmd.KonturaceUzivatelId.HasValue || cmd.KonturaceDatumCas.HasValue || cmd.ZakresleniDatum.HasValue);

        string birthNumber = await _db.Pacienti
            .Where(patient => patient.PacientID == cmd.PacientId)
            .Select(patient => patient.RodneCislo)
            .FirstOrDefaultAsync(ct)
            ?? throw new KeyNotFoundException($"Pacient {cmd.PacientId} not found");

        var series = new Serie
        {
            PacientID = cmd.PacientId,
            Name = cmd.Name,
            CtSimDatum = cmd.CtSimDatum,
            StazeniUzivatelID = cmd.StazeniUzivatelId,
            StazenoDatumCas = cmd.StazenoDatumCas,
            KonturaceUzivatelID = cmd.KonturaceUzivatelId,
            KonturaceDatumCas = cmd.KonturaceDatumCas,
            ZahajeniDatum = cmd.ZahajeniDatum,
            ZakresleniDatum = cmd.ZakresleniDatum,
            PlanovaniUzivatelID = cmd.PlanovaniUzivatelId,
            PlanovaniDatumCas = cmd.PlanovaniDatumCas,
            Note = cmd.Note,
        };

        _db.Serie.Add(series);
        await _db.SaveChangesAsync(ct);

        await EnqueueNotificationsAsync(series, birthNumber, ct);

        return await LoadDetailAsync(series.SerieID, ct);
    }

    private async Task EnqueueNotificationsAsync(Serie series, string birthNumber, CancellationToken ct)
    {
        var notifier = new WorkflowAssignmentNotifier(_db, _notifications);
        if (series.StazeniUzivatelID.HasValue)
        {
            await notifier.NotifyAsync(
                WorkflowStepAction.Download, UzivatelRole.Fyzik, series, birthNumber, series.StazeniUzivatelID.Value, series.StazenoDatumCas, ct);
        }

        if (series.KonturaceUzivatelID.HasValue)
        {
            await notifier.NotifyAsync(
                WorkflowStepAction.Contouring, UzivatelRole.Lekar, series, birthNumber, series.KonturaceUzivatelID.Value, series.KonturaceDatumCas, ct);
        }

        if (series.PlanovaniUzivatelID.HasValue)
        {
            await notifier.NotifyAsync(
                WorkflowStepAction.Planning, UzivatelRole.Fyzik, series, birthNumber, series.PlanovaniUzivatelID.Value, series.PlanovaniDatumCas, ct);
        }
    }

    private async Task<SerieDetailDto> LoadDetailAsync(int id, CancellationToken ct)
    {
        Serie series = await _db.Serie
            .Include(x => x.Pacient)
            .Include(x => x.StazeniUzivatel)
            .Include(x => x.KonturaceUzivatel)
            .Include(x => x.PlanovaniUzivatel)
            .Include(x => x.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Lokalita)
            .Include(x => x.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Technika)
            .Include(x => x.Kurzy.Where(k => k.Aktivni))
                .ThenInclude(k => k.Urychlovac)
            .FirstAsync(x => x.SerieID == id, ct);
        return SerieMapper.ToDetail(series);
    }
}
