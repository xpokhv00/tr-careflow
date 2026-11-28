namespace RT_CareFlow.Application.DTOs;

/// <summary>A course of a series, with the names of the referenced codebook items.</summary>
/// <param name="KurzID">The identifier of the course.</param>
/// <param name="SerieID">The identifier of the series the course belongs to.</param>
/// <param name="Name">The name of the course, for example "C1.1".</param>
/// <param name="LokalitaID">The identifier of the irradiated anatomical location.</param>
/// <param name="LokalitaName">The name of the location.</param>
/// <param name="TechnikaID">The identifier of the irradiation technique.</param>
/// <param name="TechnikaName">The name of the technique.</param>
/// <param name="UrychlovacID">The identifier of the accelerator.</param>
/// <param name="UrychlovacName">The name of the accelerator.</param>
/// <param name="Naplanovano">Whether the plan of the course is finished.</param>
/// <param name="Overeno">Whether the plan of the course was verified.</param>
/// <param name="Aktivni">Whether the course is in use; <c>false</c> for a deleted course.</param>
/// <param name="Note">A free-text note.</param>
/// <param name="VytvorenoKym">Who created the course.</param>
/// <param name="VytvorenoDatumCas">The UTC timestamp of the creation.</param>
/// <param name="ZmenenoKym">Who last changed the course.</param>
/// <param name="ZmenenoDatumCas">The UTC timestamp of the last change.</param>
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
    DateTime? ZmenenoDatumCas);
