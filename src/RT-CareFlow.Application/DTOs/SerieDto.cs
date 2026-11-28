namespace RT_CareFlow.Application.DTOs;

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
    DateTime? ZmenenoDatumCas
);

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
    DateTime? ZmenenoDatumCas
);
