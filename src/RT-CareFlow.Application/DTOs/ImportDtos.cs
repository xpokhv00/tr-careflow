namespace RT_CareFlow.Application.DTOs;

/// <summary>
/// One patient record as sent by an external system. Field names match the mentor's
/// pacient.json / CSV header (PatientId;LastName;FirstName;CourseId;CtSimDate).
/// Kept as raw strings so that invalid input can still be logged.
/// </summary>
public record ImportPacientItem(
    string? PatientId,
    string? LastName,
    string? FirstName,
    string? CourseId,
    string? CtSimDate);

/// <summary>Per-item outcome returned to the sender when data is received.</summary>
public record ImportPrijemVysledekDto(
    int? ImportZaznamID,
    string? RodneCislo,
    string? CourseId,
    string Vysledek,
    string? Zprava);

public record ImportPrijemDto(
    string Zdroj,
    string DavkaID,
    int Prijato,
    int Aktualizovano,
    int Ignorovano,
    int Chybne,
    IReadOnlyList<ImportPrijemVysledekDto> Polozky);

/// <summary>Row of the operator's import list (inbox + history).</summary>
public record ImportZaznamDto(
    int ImportZaznamID,
    string Zdroj,
    string DavkaID,
    string RodneCislo,
    string LastName,
    string FirstName,
    string CourseId,
    DateOnly? CtSimDatum,
    string Stav,
    string? Vysledek,
    DateTime PrijatoDatumCas,
    DateTime? ZpracovanoDatumCas,
    string? ZpracovalKym,
    int? PacientID,
    int? SerieID,
    /// <summary>Preview for pending rows: patient with this rodné číslo already exists.</summary>
    bool PacientExistuje,
    /// <summary>Preview for pending rows: that patient already has a serie with this name.</summary>
    bool SerieExistuje);

/// <summary>Per-item outcome of confirming (processing) or rejecting import rows.</summary>
public record ImportZpracovaniVysledekDto(
    int ImportZaznamID,
    string Stav,
    string? Vysledek,
    int? PacientID,
    int? SerieID);
