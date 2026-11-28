namespace RT_CareFlow.Application.DTOs;

public record WorkflowStepDto(bool Done);
public record WorkflowUserStepDto(bool Done, UzivatelRefDto? Uzivatel, DateTime? DatumCas);
public record WorkflowDateStepDto(bool Done, DateOnly? Datum)
{
    public UzivatelRefDto? Uzivatel { get; init; }
    public DateTime? DatumCas { get; init; }
}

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
    bool PlanovatChybi
)
{
    public bool SupportsStageActions => true;
}
