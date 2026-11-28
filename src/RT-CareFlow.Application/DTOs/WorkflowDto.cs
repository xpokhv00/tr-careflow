namespace RT_CareFlow.Application.DTOs;

/// <summary>A workflow step that is only done or not done.</summary>
/// <param name="Done">Whether the step is finished.</param>
public record WorkflowStepDto(bool Done);

/// <summary>A workflow step carried out by a worker at a certain time.</summary>
/// <param name="Done">Whether the step is finished: both the worker and the time are recorded.</param>
/// <param name="Uzivatel">The worker assigned to the step.</param>
/// <param name="DatumCas">The time of the step.</param>
public record WorkflowUserStepDto(bool Done, UzivatelRefDto? Uzivatel, DateTime? DatumCas);

/// <summary>A workflow step that is finished by recording its date.</summary>
/// <param name="Done">Whether the step is finished: the date is recorded.</param>
/// <param name="Datum">The date of the step.</param>
public record WorkflowDateStepDto(bool Done, DateOnly? Datum);

/// <summary>The preparation workflow of a series: five steps and the warnings shown in the work list.</summary>
/// <param name="Step1CtSim">Step 1: the CT simulation.</param>
/// <param name="Step2Stazeni">Step 2: a physicist downloaded the data.</param>
/// <param name="Step3Konturace">Step 3: a doctor contoured the series.</param>
/// <param name="Step4Zakresleni">Step 4: the contours were drawn.</param>
/// <param name="Step5Planovani">Step 5: a physicist planned the series.</param>
/// <param name="CompletedSteps">The number of finished steps.</param>
/// <param name="TotalSteps">The number of all steps.</param>
/// <param name="ZakresleniChybi">Warning: the treatment start is set but the contours are not drawn yet.</param>
/// <param name="PlanovatChybi">Warning: the contours are drawn but no planning physicist is assigned.</param>
public record WorkflowDto(
    WorkflowDateStepDto Step1CtSim,
    WorkflowUserStepDto Step2Stazeni,
    WorkflowUserStepDto Step3Konturace,
    WorkflowDateStepDto Step4Zakresleni,
    WorkflowUserStepDto Step5Planovani,
    int CompletedSteps,
    int TotalSteps,
    bool ZakresleniChybi,
    bool PlanovatChybi);
