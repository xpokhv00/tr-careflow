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
    DateTime? ZmenenoDatumCas,
    /// <summary>Imports from external systems that created this serie or added a course to it (filled on detail only).</summary>
    IReadOnlyList<SerieImportDto>? Importy = null
);

/// <summary>Audit of one import that touched the serie: where it came from, when, and who confirmed it.</summary>
public record SerieImportDto(
    int ImportZaznamID,
    string Zdroj,
    string DavkaID,
    string CourseId,
    string Stav,
    string? Vysledek,
    DateTime PrijatoDatumCas,
    DateTime? ZpracovanoDatumCas,
    string? ZpracovalKym
);
