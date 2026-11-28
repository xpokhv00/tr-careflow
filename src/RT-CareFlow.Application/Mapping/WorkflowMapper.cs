using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Mapping;

/// <summary>
/// Derives the state of the preparation workflow from a series. Four stages are counted: download of the
/// data, drawing of the contours (which includes the contouring), planning and the start of the treatment.
/// </summary>
/// <example>
/// <code>
/// WorkflowDto workflow = WorkflowMapper.Map(series);
/// bool allStepsDone = workflow.CompletedSteps == workflow.TotalSteps;
/// </code>
/// </example>
public static class WorkflowMapper
{
    private const int TotalSteps = 4;

    /// <summary>
    /// Evaluates the steps. Download and planning are done when both the worker and the time are recorded;
    /// drawing is done when the contours have a date, or at least the contouring has a time; the treatment
    /// start and the CT simulation are done when their date is recorded.
    /// </summary>
    /// <param name="s">The series; the workflow workers have to be loaded to appear in the result.</param>
    /// <returns>The steps, the number of finished stages and the two warnings shown in the work list.</returns>
    public static WorkflowDto Map(Serie s)
    {
        DateOnly? contoursDrawnOn = s.EffectiveZakresleniDatum;

        var step1 = new WorkflowDateStepDto(s.CtSimDatum.HasValue, s.CtSimDatum);
        var step2 = new WorkflowUserStepDto(
            s.StazeniUzivatelID.HasValue && s.StazenoDatumCas.HasValue,
            ToReference(s.StazeniUzivatel),
            s.StazenoDatumCas);
        var step3 = new WorkflowUserStepDto(
            contoursDrawnOn.HasValue,
            ToReference(s.KonturaceUzivatel),
            s.KonturaceDatumCas);
        var step4 = new WorkflowDateStepDto(contoursDrawnOn.HasValue, contoursDrawnOn);
        var step5 = new WorkflowUserStepDto(
            s.PlanovaniUzivatelID.HasValue && s.PlanovaniDatumCas.HasValue,
            ToReference(s.PlanovaniUzivatel),
            s.PlanovaniDatumCas);
        var treatmentStart = new WorkflowDateStepDto(s.ZahajeniDatum.HasValue, s.ZahajeniDatum)
        {
            Uzivatel = ToReference(s.ZahajeniUzivatel),
            DatumCas = s.ZahajeniDatumCas,
        };

        int completed = new[] { step2.Done, step4.Done, step5.Done, treatmentStart.Done }.Count(done => done);
        bool contoursMissing = treatmentStart.Done && !step4.Done;
        bool plannerMissing = step4.Done && !s.PlanovaniUzivatelID.HasValue;

        return new WorkflowDto(
            step1, step2, step3, step4, step5, treatmentStart, completed, TotalSteps, contoursMissing, plannerMissing);
    }

    private static UzivatelRefDto? ToReference(Uzivatel? worker) =>
        worker is null ? null : new UzivatelRefDto(worker.UzivatelID, worker.FullName, worker.Role);
}
