namespace RT_CareFlow.Api.Contracts;

/// <summary>Body of the request that records a stage of the series workflow.</summary>
/// <param name="PlannedAt">
/// The time of the planning as the worker typed it in: a local date and time without an offset, for
/// example <c>2026-11-10T07:00:00</c>. Required for the stage <c>Planovani</c>, ignored by the other stages.
/// </param>
public sealed record WorkflowStageRequest(DateTime? PlannedAt);
