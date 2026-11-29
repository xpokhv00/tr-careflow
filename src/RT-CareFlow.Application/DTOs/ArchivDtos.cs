namespace RT_CareFlow.Application.DTOs;

/// <summary>One course of an archived serie (read-only archive view).</summary>
public record ArchivKurzDto(
    int KurzID,
    string Name,
    string? Lokalita,
    string? Technika,
    /// <summary>Machine (urychlovač) name, e.g. "LU2".</summary>
    string? Urychlovac,
    int? UrychlovacID,
    bool Naplanovano,
    bool Overeno,
    int? PocetFrakci,
    string? Note);

/// <summary>One archived serie with its patient, people, dates and courses — the old Access "Archiv pacientů".</summary>
public record ArchivSerieDto(
    int SerieID,
    int PacientID,
    string RodneCislo,
    string LastName,
    string FirstName,
    string SerieName,
    /// <summary>Physicist who downloaded the data (Staženo).</summary>
    string? Stazeno,
    DateTime? StazenoDatumCas,
    /// <summary>Doctor who contoured (in Access "Plánující lékař").</summary>
    string? Lekar,
    DateTime? KonturaceDatumCas,
    DateOnly? CtSimDatum,
    DateOnly? ZahajeniDatum,
    DateOnly? ZakresleniDatum,
    /// <summary>Physicist who planned (Plánuje).</summary>
    string? Planuje,
    DateTime? PlanovaniDatumCas,
    string? Note,
    /// <summary>When the serie was archived (last change of the archived serie).</summary>
    DateTime? ArchivovanoDatumCas,
    IReadOnlyList<ArchivKurzDto> Kurzy);
