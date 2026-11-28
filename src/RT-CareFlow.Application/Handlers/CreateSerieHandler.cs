using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class CreateSerieHandler : IRequestHandler<CreateSerieCommand, SerieDetailDto>
{
    private readonly IAppDbContext _db;
    private readonly IWorkflowNotificationService _notifications;
    private readonly ICurrentUserService _currentUser;

    public CreateSerieHandler(IAppDbContext db, IWorkflowNotificationService notifications, ICurrentUserService currentUser)
    {
        _db = db;
        _notifications = notifications;
        _currentUser = currentUser;
    }

    public async Task<SerieDetailDto> Handle(CreateSerieCommand cmd, CancellationToken ct)
    {
        SerieWorkflowPermissions.Demand(_currentUser,
            cmd.StazeniUzivatelId.HasValue || cmd.StazenoDatumCas.HasValue ||
            cmd.PlanovaniUzivatelId.HasValue || cmd.PlanovaniDatumCas.HasValue,
            cmd.KonturaceUzivatelId.HasValue || cmd.KonturaceDatumCas.HasValue || cmd.ZakresleniDatum.HasValue);

        var serie = new Serie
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
            Note = cmd.Note
        };

        _db.Serie.Add(serie);
        await _db.SaveChangesAsync(ct);

        await EnqueueNotificationsAsync(serie, ct);

        return await LoadDetailAsync(serie.SerieID, ct);
    }

    private async Task EnqueueNotificationsAsync(Serie serie, CancellationToken ct)
    {
        if (serie.StazeniUzivatelID.HasValue)
            await _notifications.EnqueueAsync(new WorkflowStepAssignedEvent("stazeni", serie.SerieID, "", serie.Name, serie.StazeniUzivatelID.Value, "", "Fyzik", serie.StazenoDatumCas ?? DateTime.UtcNow), ct);
        if (serie.KonturaceUzivatelID.HasValue)
            await _notifications.EnqueueAsync(new WorkflowStepAssignedEvent("konturace", serie.SerieID, "", serie.Name, serie.KonturaceUzivatelID.Value, "", "Lekar", serie.KonturaceDatumCas ?? DateTime.UtcNow), ct);
        if (serie.PlanovaniUzivatelID.HasValue)
            await _notifications.EnqueueAsync(new WorkflowStepAssignedEvent("planovani", serie.SerieID, "", serie.Name, serie.PlanovaniUzivatelID.Value, "", "Fyzik", serie.PlanovaniDatumCas ?? DateTime.UtcNow), ct);
    }

    private async Task<SerieDetailDto> LoadDetailAsync(int id, CancellationToken ct)
    {
        var s = await _db.Serie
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
        return SerieMapper.ToDetail(s);
    }
}
