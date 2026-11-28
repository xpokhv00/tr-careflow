namespace RT_CareFlow.Application.DTOs;

/// <summary>A series as shown in the work list.</summary>
/// <param name="SerieID">The identifier of the series.</param>
/// <param name="PacientID">The identifier of the patient.</param>
/// <param name="RodneCislo">The birth number of the patient.</param>
/// <param name="PacientFullName">The surname and first name of the patient.</param>
/// <param name="Name">The name of the series, for example "C1".</param>
/// <param name="CtSimDatum">The date of the CT simulation.</param>
/// <param name="ZahajeniDatum">The date when the treatment starts.</param>
/// <param name="OVS">The planning deadline: the last working day before the treatment start.</param>
/// <param name="ZakresleniDatum">The date when the contours were drawn, or the day of the contouring when only that is recorded.</param>
/// <param name="Archivovano">Whether the series is archived.</param>
/// <param name="Odstraneno">Whether the series was deleted.</param>
/// <param name="Workflow">The state of the workflow steps.</param>
/// <param name="VytvorenoKym">Who created the series.</param>
/// <param name="VytvorenoDatumCas">The UTC timestamp of the creation.</param>
/// <param name="ZmenenoKym">Who last changed the series.</param>
/// <param name="ZmenenoDatumCas">The UTC timestamp of the last change.</param>
public record SerieListItemDto(
    int SerieID,
    int PacientID,
    string RodneCislo,
    string PacientFullName,
    string Name,
    DateOnly? CtSimDatum,
    DateOnly? ZahajeniDatum,
    DateOnly? OVS,
    DateOnly? ZakresleniDatum,
    bool Archivovano,
    bool Odstraneno,
    WorkflowDto Workflow,
    string VytvorenoKym,
    DateTime VytvorenoDatumCas,
    string? ZmenenoKym,
    DateTime? ZmenenoDatumCas);

/// <summary>A series with its note and active courses, as shown on the detail page.</summary>
/// <param name="SerieID">The identifier of the series.</param>
/// <param name="PacientID">The identifier of the patient.</param>
/// <param name="RodneCislo">The birth number of the patient.</param>
/// <param name="PacientFullName">The surname and first name of the patient.</param>
/// <param name="Name">The name of the series, for example "C1".</param>
/// <param name="CtSimDatum">The date of the CT simulation.</param>
/// <param name="ZahajeniDatum">The date when the treatment starts.</param>
/// <param name="OVS">The planning deadline: the last working day before the treatment start.</param>
/// <param name="ZakresleniDatum">The date when the contours were drawn, or the day of the contouring when only that is recorded.</param>
/// <param name="Archivovano">Whether the series is archived.</param>
/// <param name="Odstraneno">Whether the series was deleted.</param>
/// <param name="Note">A free-text note.</param>
/// <param name="Workflow">The state of the workflow steps.</param>
/// <param name="Kurzy">The active courses of the series.</param>
/// <param name="VytvorenoKym">Who created the series.</param>
/// <param name="VytvorenoDatumCas">The UTC timestamp of the creation.</param>
/// <param name="ZmenenoKym">Who last changed the series.</param>
/// <param name="ZmenenoDatumCas">The UTC timestamp of the last change.</param>
public record SerieDetailDto(
    int SerieID,
    int PacientID,
    string RodneCislo,
    string PacientFullName,
    string Name,
    DateOnly? CtSimDatum,
    DateOnly? ZahajeniDatum,
    DateOnly? OVS,
    DateOnly? ZakresleniDatum,
    bool Archivovano,
    bool Odstraneno,
    string? Note,
    WorkflowDto Workflow,
    IReadOnlyList<KurzDto> Kurzy,
    string VytvorenoKym,
    DateTime VytvorenoDatumCas,
    string? ZmenenoKym,
    DateTime? ZmenenoDatumCas);
