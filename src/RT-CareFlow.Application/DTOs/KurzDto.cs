namespace RT_CareFlow.Application.DTOs;

public record KurzDto(
    int KurzID,
    int SerieID,
    string Name,
    int? LokalitaID,
    string? LokalitaName,
    int? TechnikaID,
    string? TechnikaName,
    int? UrychlovacID,
    string? UrychlovacName,
    bool Naplanovano,
    bool Overeno,
    bool Aktivni,
    string? Note,
    string VytvorenoKym,
    DateTime VytvorenoDatumCas,
    string? ZmenenoKym,
    DateTime? ZmenenoDatumCas,
    /// <summary>Prescribed number of fractions (treatment days); null = not decided yet.</summary>
    int? PocetFrakci = null
);
