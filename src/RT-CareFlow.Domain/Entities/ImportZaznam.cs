namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// One patient/series record received from an external system (API or CSV batch).
/// Serves both as the "inbox" waiting for operator confirmation and as the processing log.
/// </summary>
public class ImportZaznam
{
    /// <summary>Gets or sets the primary key.</summary>
    public int ImportZaznamID { get; set; }

    /// <summary>Gets or sets the source system, for example the API key name ("ARIA") or "CSV".</summary>
    public string Zdroj { get; set; } = default!;

    /// <summary>Gets or sets the batch or request identifier (file name, <c>X-Request-Id</c> header, or a generated one).</summary>
    public string DavkaID { get; set; } = default!;

    /// <summary>Gets or sets the identifier of the batch (<see cref="ImportDavka"/>) this row last arrived in.</summary>
    public int? ImportDavkaID { get; set; }

    /// <summary>
    /// Gets or sets the birth number of the patient as received, digits only.
    /// An invalid value is kept (shortened) so that the operator can see what arrived.
    /// </summary>
    public string RodneCislo { get; set; } = default!;

    /// <summary>Gets or sets the surname of the patient as received.</summary>
    public string LastName { get; set; } = default!;

    /// <summary>Gets or sets the first name of the patient as received.</summary>
    public string FirstName { get; set; } = default!;

    /// <summary>
    /// Gets or sets the course identifier in the external system, for example "C2.1".
    /// The part before the first dot is the name of the series.
    /// </summary>
    public string CourseId { get; set; } = default!;

    /// <summary>Gets or sets the date of the CT simulation, when the external system sent one.</summary>
    public DateOnly? CtSimDatum { get; set; }

    /// <summary>Gets or sets the processing state of the row.</summary>
    public ImportStav Stav { get; set; } = ImportStav.Prijato;

    /// <summary>Gets or sets the text shown to the operator that explains what happened to the row.</summary>
    public string? Vysledek { get; set; }

    /// <summary>Gets or sets the UTC timestamp when the row was received (or last refreshed by a newer batch).</summary>
    public DateTime PrijatoDatumCas { get; set; }

    /// <summary>Gets or sets the UTC timestamp when an operator confirmed or rejected the row.</summary>
    public DateTime? ZpracovanoDatumCas { get; set; }

    /// <summary>Gets or sets the name of the operator who confirmed or rejected the row.</summary>
    public string? ZpracovalKym { get; set; }

    /// <summary>Gets or sets the identifier of the patient the row was matched to or created.</summary>
    public int? PacientID { get; set; }

    /// <summary>Gets or sets the identifier of the series the row created, or of the series that already existed.</summary>
    public int? SerieID { get; set; }

    /// <summary>Gets or sets the raw received data as JSON, kept for audit and re-processing.</summary>
    public string Payload { get; set; } = default!;
}

/// <summary>Processing states of an import row. The names are stored in the database and sent in the JSON.</summary>
public enum ImportStav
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
}
