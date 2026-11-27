using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class UpdateSerieHandler : IRequestHandler<UpdateSerieCommand, SerieDetailDto>
{
    private readonly IAppDbContext _db;
    private readonly IWorkflowNotificationService _notifications;

    public UpdateSerieHandler(IAppDbContext db, IWorkflowNotificationService notifications)
    {
        _db = db;
        _notifications = notifications;
    }

    public async Task<SerieDetailDto> Handle(UpdateSerieCommand cmd, CancellationToken ct)
    {
        var serie = await _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");

        bool stazeniChanged = serie.StazeniUzivatelID != cmd.StazeniUzivatelId;
        bool konturaceChanged = serie.KonturaceUzivatelID != cmd.KonturaceUzivatelId;
        bool planovaniChanged = serie.PlanovaniUzivatelID != cmd.PlanovaniUzivatelId;

        serie.Name = cmd.Name;
        serie.CtSimDatum = cmd.CtSimDatum;
        serie.StazeniUzivatelID = cmd.StazeniUzivatelId;
        serie.StazenoDatumCas = cmd.StazenoDatumCas;
        serie.KonturaceUzivatelID = cmd.KonturaceUzivatelId;
        serie.KonturaceDatumCas = cmd.KonturaceDatumCas;
        serie.ZahajeniDatum = cmd.ZahajeniDatum;
        serie.ZakresleniDatum = cmd.ZakresleniDatum;
        serie.PlanovaniUzivatelID = cmd.PlanovaniUzivatelId;
        serie.PlanovaniDatumCas = cmd.PlanovaniDatumCas;
        serie.Note = cmd.Note;

        await _db.SaveChangesAsync(ct);

        if (stazeniChanged && cmd.StazeniUzivatelId.HasValue)
            await _notifications.EnqueueAsync(new WorkflowStepAssignedEvent("stazeni", serie.SerieID, serie.Pacient.RodneCislo, serie.Name, cmd.StazeniUzivatelId.Value, "", "Fyzik", cmd.StazenoDatumCas ?? DateTime.UtcNow), ct);
        if (konturaceChanged && cmd.KonturaceUzivatelId.HasValue)
            await _notifications.EnqueueAsync(new WorkflowStepAssignedEvent("konturace", serie.SerieID, serie.Pacient.RodneCislo, serie.Name, cmd.KonturaceUzivatelId.Value, "", "Lekar", cmd.KonturaceDatumCas ?? DateTime.UtcNow), ct);
        if (planovaniChanged && cmd.PlanovaniUzivatelId.HasValue)
            await _notifications.EnqueueAsync(new WorkflowStepAssignedEvent("planovani", serie.SerieID, serie.Pacient.RodneCislo, serie.Name, cmd.PlanovaniUzivatelId.Value, "", "Fyzik", cmd.PlanovaniDatumCas ?? DateTime.UtcNow), ct);

        var updated = await _db.Serie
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
