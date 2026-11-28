using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Mapping;

public static class WorkflowMapper
{
    public static WorkflowDto Map(Serie s)
    {
        var step1 = new WorkflowDateStepDto(s.CtSimDatum.HasValue, s.CtSimDatum);
        var step2 = new WorkflowUserStepDto(
            s.StazeniUzivatelID.HasValue && s.StazenoDatumCas.HasValue,
            s.StazeniUzivatel is null ? null : new UzivatelRefDto(s.StazeniUzivatel.UzivatelID, s.StazeniUzivatel.FullName, s.StazeniUzivatel.Role),
            s.StazenoDatumCas);
        var step3 = new WorkflowUserStepDto(
            s.EffectiveZakresleniDatum.HasValue,
            s.KonturaceUzivatel is null ? null : new UzivatelRefDto(s.KonturaceUzivatel.UzivatelID, s.KonturaceUzivatel.FullName, s.KonturaceUzivatel.Role),
            s.KonturaceDatumCas);
        var step4 = new WorkflowDateStepDto(s.EffectiveZakresleniDatum.HasValue, s.EffectiveZakresleniDatum);
        var step5 = new WorkflowUserStepDto(
            s.PlanovaniUzivatelID.HasValue && s.PlanovaniDatumCas.HasValue,
            s.PlanovaniUzivatel is null ? null : new UzivatelRefDto(s.PlanovaniUzivatel.UzivatelID, s.PlanovaniUzivatel.FullName, s.PlanovaniUzivatel.Role),
            s.PlanovaniDatumCas);

        var zahajeni = new WorkflowDateStepDto(s.ZahajeniDatum.HasValue, s.ZahajeniDatum)
        {
            Uzivatel = s.ZahajeniUzivatel is { } starter
                ? new UzivatelRefDto(starter.UzivatelID, starter.FullName, starter.Role)
                : null,
            DatumCas = s.ZahajeniDatumCas
        };
        int completed = new[] { step2.Done, step4.Done, step5.Done, zahajeni.Done }.Count(x => x);
        bool zakresleniChybi = zahajeni.Done && !step4.Done;
        bool planovatChybi = step4.Done && !s.PlanovaniUzivatelID.HasValue;

        return new WorkflowDto(step1, step2, step3, step4, step5, zahajeni, completed, 4, zakresleniChybi, planovatChybi);
    }
}
