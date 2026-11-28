using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.DTOs;

/// <summary>
/// One patient record as sent by an external system. The field names match the JSON and the CSV header
/// given by the assignment (<c>PatientId;LastName;FirstName;CourseId;CtSimDate</c>).
/// The values are kept as raw strings so that invalid input can still be logged.
/// </summary>
/// <param name="PatientId">The birth number of the patient, with or without the slash.</param>
/// <param name="LastName">The surname of the patient.</param>
/// <param name="FirstName">The first name of the patient.</param>
/// <param name="CourseId">The course identifier, for example "C2.1" (course 1 of the series C2).</param>
/// <param name="CtSimDate">The date of the CT simulation as <c>yyyy-MM-dd</c> or <c>dd.MM.yyyy</c>.</param>
public record ImportPacientItem(
    string? PatientId,
    string? LastName,
    string? FirstName,
    string? CourseId,
    string? CtSimDate);

/// <summary>What happened to one record when a batch was received.</summary>
public enum ImportPrijemVysledek
{
    /// <summary>Stored as a new row that waits for operator confirmation.</summary>
    Prijato,

    /// <summary>The same record was already waiting; its row was refreshed with the new data.</summary>
    Aktualizovano,

    /// <summary>The same record was already processed, so nothing was stored.</summary>
    Ignorovano,

    /// <summary>The data are invalid; the record was stored as a row in the error state.</summary>
    Chyba,
}

/// <summary>Per-item outcome returned to the sender when data is received.</summary>
/// <param name="ImportZaznamID">The identifier of the import row that holds the record.</param>
/// <param name="RodneCislo">The birth number of the record.</param>
/// <param name="CourseId">The course identifier of the record.</param>
/// <param name="Vysledek">What happened to the record.</param>
/// <param name="Zprava">The explanation of the outcome, for example the list of validation errors.</param>
public record ImportPrijemVysledekDto(
    int? ImportZaznamID,
    string? RodneCislo,
    string? CourseId,
    ImportPrijemVysledek Vysledek,
    string? Zprava);

/// <summary>Receipt returned to the sender of a batch: the counters and the outcome of every record.</summary>
/// <param name="ImportDavkaID">The identifier of the batch in the import history.</param>
/// <param name="Zdroj">The source system.</param>
/// <param name="DavkaID">The batch identifier given by the sender, or the generated one.</param>
/// <param name="Prijato">The number of records stored as new rows waiting for confirmation.</param>
/// <param name="Aktualizovano">The number of records that refreshed a row already waiting for confirmation.</param>
/// <param name="Ignorovano">The number of records ignored because the same record was already processed.</param>
/// <param name="Chybne">The number of records with invalid data.</param>
/// <param name="Polozky">The outcome of every record, in the order they were sent.</param>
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
/// <param name="ImportZaznamID">The identifier of the import row.</param>
/// <param name="Zdroj">The source system.</param>
/// <param name="DavkaID">The batch or request identifier.</param>
/// <param name="ImportDavkaID">The identifier of the batch the row last arrived in.</param>
/// <param name="RodneCislo">The birth number of the patient as received.</param>
/// <param name="LastName">The surname of the patient as received.</param>
/// <param name="FirstName">The first name of the patient as received.</param>
/// <param name="CourseId">The course identifier in the external system.</param>
/// <param name="CtSimDatum">The date of the CT simulation.</param>
/// <param name="Stav">The processing state of the row.</param>
/// <param name="Vysledek">The text that explains what happened to the row.</param>
/// <param name="PrijatoDatumCas">The UTC timestamp when the row was received.</param>
/// <param name="ZpracovanoDatumCas">The UTC timestamp when an operator confirmed or rejected the row.</param>
/// <param name="ZpracovalKym">The name of the operator who confirmed or rejected the row.</param>
/// <param name="PacientID">The identifier of the patient the row was matched to or created.</param>
/// <param name="SerieID">The identifier of the series the row created or matched.</param>
/// <param name="PacientExistuje">Preview for pending rows: a patient with this birth number already exists.</param>
/// <param name="SerieExistuje">Preview for pending rows: that patient already has a series with this name.</param>
/// <param name="KurzExistuje">
/// Preview for pending rows: confirming the row would create nothing, because that series already has this
/// course (or the row names only the series). When the series exists and this is <c>false</c>, confirming
/// adds the course to the series.
/// </param>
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
    ImportStav Stav,
    string? Vysledek,
    DateTime PrijatoDatumCas,
    DateTime? ZpracovanoDatumCas,
    string? ZpracovalKym,
    int? PacientID,
    int? SerieID,
    bool PacientExistuje,
    bool SerieExistuje,
    bool KurzExistuje);

/// <summary>One received batch (CSV file or API request) in the history.</summary>
/// <param name="ImportDavkaID">The identifier of the batch.</param>
/// <param name="Zdroj">The source system.</param>
/// <param name="Typ">The channel the batch arrived through.</param>
/// <param name="DavkaID">The batch identifier: the file name or the request identifier.</param>
/// <param name="PrijatoDatumCas">The UTC timestamp when the batch was received.</param>
/// <param name="Stav">The outcome of the batch.</param>
/// <param name="PocetZaznamu">The number of records the batch contained.</param>
/// <param name="PocetNovych">The number of records stored as new rows.</param>
/// <param name="PocetAktualizovanych">The number of records that refreshed a waiting row.</param>
/// <param name="PocetIgnorovanych">The number of records ignored as already processed.</param>
/// <param name="PocetChyb">The number of records with invalid data.</param>
/// <param name="Chyba">The file-level error or the summary of the row errors.</param>
/// <param name="SouborAkce">What happened to the CSV file.</param>
/// <param name="PocetCekajicich">How many rows of this batch are still waiting for confirmation.</param>
public record ImportDavkaDto(
    int ImportDavkaID,
    string Zdroj,
    ImportDavkaTyp Typ,
    string DavkaID,
    DateTime PrijatoDatumCas,
    ImportDavkaStav Stav,
    int PocetZaznamu,
    int PocetNovych,
    int PocetAktualizovanych,
    int PocetIgnorovanych,
    int PocetChyb,
    string? Chyba,
    string? SouborAkce,
    int PocetCekajicich);

/// <summary>State of an import row after an operator confirmed or rejected it, or <c>NotFound</c> when there is no such row.</summary>
public enum ImportZpracovaniStav
{
    /// <summary>Received, waiting for operator confirmation.</summary>
    Prijato,

    /// <summary>Confirmed and processed: the patient and/or the series were created.</summary>
    Zpracovano,

    /// <summary>Confirmed, but the series already existed, so nothing was created.</summary>
    Duplicita,

    /// <summary>Rejected by the operator.</summary>
    Zamitnuto,

    /// <summary>Invalid data, or the processing failed; the row can be retried.</summary>
    Chyba,

    /// <summary>The requested import row does not exist.</summary>
    NotFound,
}

/// <summary>Per-item outcome of confirming (processing) or rejecting import rows.</summary>
/// <param name="ImportZaznamID">The identifier of the import row.</param>
/// <param name="Stav">The state of the row after the operation, or <c>NotFound</c> when the row does not exist.</param>
/// <param name="Vysledek">The text that explains the outcome.</param>
/// <param name="PacientID">The identifier of the created or matched patient.</param>
/// <param name="SerieID">The identifier of the created or already existing series.</param>
public record ImportZpracovaniVysledekDto(
    int ImportZaznamID,
    ImportZpracovaniStav Stav,
    string? Vysledek,
    int? PacientID,
    int? SerieID);
