namespace RT_CareFlow.Application.DTOs;

/// <summary>A workflow step that is only done or not done.</summary>
/// <param name="Done">Whether the step is finished.</param>
public record WorkflowStepDto(bool Done);

/// <summary>A workflow step carried out by a worker at a certain time.</summary>
/// <param name="Done">Whether the step is finished.</param>
/// <param name="Uzivatel">The worker assigned to the step.</param>
/// <param name="DatumCas">The time of the step.</param>
public record WorkflowUserStepDto(bool Done, UzivatelRefDto? Uzivatel, DateTime? DatumCas);

/// <summary>A workflow step that is finished by recording its date.</summary>
/// <param name="Done">Whether the step is finished: the date is recorded.</param>
/// <param name="Datum">The date of the step.</param>
public record WorkflowDateStepDto(bool Done, DateOnly? Datum)
{
    /// <summary>Gets the worker who recorded the step, when the step keeps track of it.</summary>
    public UzivatelRefDto? Uzivatel { get; init; }

    /// <summary>Gets the time when the step was recorded, when the step keeps track of it.</summary>
    public DateTime? DatumCas { get; init; }
}

/// <summary>
/// The preparation workflow of a series and the warnings shown in the work list. Four stages are counted:
/// download, drawing of the contours, planning and treatment start. The CT simulation and the contouring
/// are reported as well, but they are not counted.
/// </summary>
/// <param name="Step1CtSim">The CT simulation; not counted among the finished steps.</param>
/// <param name="Step2Stazeni">A physicist downloaded the data.</param>
/// <param name="Step3Konturace">
/// The doctor and the time of the contouring. Contouring and drawing are one stage, so the step is done
/// exactly when <paramref name="Step4Zakresleni"/> is done; it is not counted on its own.
/// </param>
/// <param name="Step4Zakresleni">A doctor contoured the series and drew the contours.</param>
/// <param name="Step5Planovani">A physicist planned the series.</param>
/// <param name="StepZahajeni">The treatment started; names the worker who recorded it and the time, when known.</param>
/// <param name="CompletedSteps">The number of finished stages out of <paramref name="TotalSteps"/>.</param>
/// <param name="TotalSteps">The number of counted stages.</param>
/// <param name="ZakresleniChybi">Warning: the treatment start is set but the contours are not drawn yet.</param>
/// <param name="PlanovatChybi">Warning: the contours are drawn but no planning physicist is assigned.</param>
public record WorkflowDto(
    WorkflowDateStepDto Step1CtSim,
    WorkflowUserStepDto Step2Stazeni,
    WorkflowUserStepDto Step3Konturace,
    WorkflowDateStepDto Step4Zakresleni,
    WorkflowUserStepDto Step5Planovani,
    WorkflowDateStepDto StepZahajeni,
    int CompletedSteps,
    int TotalSteps,
    bool ZakresleniChybi,
    bool PlanovatChybi)
{
    /// <summary>
    /// Gets a value indicating whether the stages can be recorded one by one
    /// (<c>POST /api/v1/serie/{id}/workflow/{stage}</c>). It is always <c>true</c>; a client uses it to
    /// tell this API from an older one.
    /// </summary>
    public bool SupportsStageActions => true;
}
