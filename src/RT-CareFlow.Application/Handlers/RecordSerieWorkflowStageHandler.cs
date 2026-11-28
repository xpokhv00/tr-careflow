using MediatR;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Handlers;

public class RecordSerieWorkflowStageHandler(IAppDbContext db, ICurrentUserService currentUser)
    : IRequestHandler<RecordSerieWorkflowStageCommand>
{
    private static readonly TimeZoneInfo Prague = TimeZoneInfo.FindSystemTimeZoneById("Europe/Prague");

    public async Task Handle(RecordSerieWorkflowStageCommand cmd, CancellationToken ct)
    {
        SerieWorkflowPermissions.Demand(currentUser,
            cmd.Stage is SerieWorkflowStage.Stazeni or SerieWorkflowStage.Planovani,
            cmd.Stage == SerieWorkflowStage.Zakresleni);

        var serie = await db.Serie.FirstOrDefaultAsync(s => s.SerieID == cmd.SerieId, ct)
            ?? throw new KeyNotFoundException($"Serie {cmd.SerieId} not found");
        if (serie.Archivovano || serie.Odstraneno)
            throw new ForbiddenException("Workflow archivované nebo odstraněné série nelze měnit.");

        var now = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Prague);
        switch (cmd.Stage)
        {
            case SerieWorkflowStage.Stazeni when !serie.StazeniUzivatelID.HasValue || !serie.StazenoDatumCas.HasValue:
                serie.StazeniUzivatelID = cmd.UserId;
                serie.StazenoDatumCas = now;
                break;
            case SerieWorkflowStage.Zakresleni when !serie.EffectiveZakresleniDatum.HasValue:
                serie.KonturaceUzivatelID = cmd.UserId;
                serie.KonturaceDatumCas = now;
                serie.ZakresleniDatum = DateOnly.FromDateTime(now);
                break;
            case SerieWorkflowStage.Planovani:
                serie.PlanovaniUzivatelID = cmd.UserId;
                serie.PlanovaniDatumCas = cmd.PlannedAt;
                break;
            case SerieWorkflowStage.Zahajeni when !serie.ZahajeniDatum.HasValue:
                serie.ZahajeniUzivatelID = cmd.UserId;
                serie.ZahajeniDatumCas = now;
                serie.ZahajeniDatum = DateOnly.FromDateTime(now);
                break;
            default:
                return;
        }

        await db.SaveChangesAsync(ct);
    }
}
