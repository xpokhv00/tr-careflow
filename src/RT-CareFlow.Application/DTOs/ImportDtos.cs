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
    /// <summary>Serie the course belongs to ("C2.1" → "C2"); null when courseId is invalid.</summary>
    string? Serie,
    /// <summary>Course name as it will be stored ("C2.1"); null when courseId is invalid.</summary>
    string? Kurz,
    string Vysledek,
    string? Zprava);

public record ImportPrijemDto(
    int ImportDavkaID,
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
    int? ImportDavkaID,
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
    bool SerieExistuje,
    /// <summary>Preview for pending rows: that serie already contains this course → confirming creates nothing.</summary>
    bool KurzExistuje,
    /// <summary>Serie the course belongs to ("C2.1" → "C2").</summary>
    string Serie);

/// <summary>One received batch (CSV file or API request) in the history.</summary>
public record ImportDavkaDto(
    int ImportDavkaID,
    string Zdroj,
    string Typ,
    string DavkaID,
    DateTime PrijatoDatumCas,
    string Stav,
    int PocetZaznamu,
    int PocetNovych,
    int PocetAktualizovanych,
    int PocetIgnorovanych,
    int PocetChyb,
    string? Chyba,
    string? SouborAkce,
    /// <summary>How many rows of this batch are still waiting for confirmation.</summary>
    int PocetCekajicich);

/// <summary>Per-item outcome of confirming (processing) or rejecting import rows.</summary>
public record ImportZpracovaniVysledekDto(
    int ImportZaznamID,
    string Stav,
    string? Vysledek,
    int? PacientID,
    int? SerieID);
