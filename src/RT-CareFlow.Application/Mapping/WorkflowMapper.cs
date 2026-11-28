using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Mapping;

/// <summary>
/// Derives the state of the preparation workflow from a series. The workflow has five steps:
/// CT simulation, download of the data, contouring, drawing of the contours and planning.
/// </summary>
/// <example>
/// <code>
/// WorkflowDto workflow = WorkflowMapper.Map(series);
/// bool allStepsDone = workflow.CompletedSteps == workflow.TotalSteps;
/// </code>
/// </example>
public static class WorkflowMapper
{
    private const int TotalSteps = 5;

    /// <summary>
    /// Evaluates the five steps. A date step is done when its date is recorded; a worker step is done
    /// when both the worker and the time are recorded.
    /// </summary>
    /// <param name="s">The series; the three workflow workers have to be loaded to appear in the result.</param>
    /// <returns>The steps, the number of finished ones and the two warnings shown in the work list.</returns>
    public static WorkflowDto Map(Serie s)
    {
        var step1 = new WorkflowDateStepDto(s.CtSimDatum.HasValue, s.CtSimDatum);
        var step2 = new WorkflowUserStepDto(
            s.StazeniUzivatelID.HasValue && s.StazenoDatumCas.HasValue,
            s.StazeniUzivatel is null ? null : new UzivatelRefDto(s.StazeniUzivatel.UzivatelID, s.StazeniUzivatel.FullName, s.StazeniUzivatel.Role),
            s.StazenoDatumCas);
        var step3 = new WorkflowUserStepDto(
            s.KonturaceUzivatelID.HasValue && s.KonturaceDatumCas.HasValue,
            s.KonturaceUzivatel is null ? null : new UzivatelRefDto(s.KonturaceUzivatel.UzivatelID, s.KonturaceUzivatel.FullName, s.KonturaceUzivatel.Role),
            s.KonturaceDatumCas);
        var step4 = new WorkflowDateStepDto(s.ZakresleniDatum.HasValue, s.ZakresleniDatum);
        var step5 = new WorkflowUserStepDto(
            s.PlanovaniUzivatelID.HasValue && s.PlanovaniDatumCas.HasValue,
            s.PlanovaniUzivatel is null ? null : new UzivatelRefDto(s.PlanovaniUzivatel.UzivatelID, s.PlanovaniUzivatel.FullName, s.PlanovaniUzivatel.Role),
            s.PlanovaniDatumCas);

        int completed = new[] { step1.Done, step2.Done, step3.Done, step4.Done, step5.Done }.Count(done => done);
        bool contoursMissing = s.ZahajeniDatum.HasValue && !s.ZakresleniDatum.HasValue;
        bool plannerMissing = s.ZakresleniDatum.HasValue && !s.PlanovaniUzivatelID.HasValue;

        return new WorkflowDto(step1, step2, step3, step4, step5, completed, TotalSteps, contoursMissing, plannerMissing);
    }
}
