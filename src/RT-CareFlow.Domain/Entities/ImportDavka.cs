namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// One received batch: a CSV file from the shared folder or one API request.
/// History of receiving data from external systems (when, from whom, which batch, result, error).
/// </summary>
public class ImportDavka
{
    /// <summary>Gets or sets the primary key.</summary>
    public int ImportDavkaID { get; set; }

    /// <summary>Gets or sets the source system: the API key name (for example "ARIA") or "CSV".</summary>
    public string Zdroj { get; set; } = default!;

    /// <summary>Gets or sets the channel the batch arrived through.</summary>
    public ImportDavkaTyp Typ { get; set; }

    /// <summary>Gets or sets the batch identifier: the file name, or the <c>X-Request-Id</c> of the API request.</summary>
    public string DavkaID { get; set; } = default!;

    /// <summary>
    /// Gets or sets the SHA-256 hash of the CSV file, which recognises a file that was already read.
    /// It is <c>null</c> for API requests and for a file that the operator asked to read again.
    /// </summary>
    public string? HashSouboru { get; set; }

    /// <summary>Gets or sets the UTC timestamp when the batch was received.</summary>
    public DateTime PrijatoDatumCas { get; set; }

    /// <summary>Gets or sets the outcome of the batch.</summary>
    public ImportDavkaStav Stav { get; set; } = ImportDavkaStav.Prijato;

    /// <summary>Gets or sets the number of records the batch contained.</summary>
    public int PocetZaznamu { get; set; }

    /// <summary>Gets or sets the number of records stored as new rows waiting for confirmation.</summary>
    public int PocetNovych { get; set; }

    /// <summary>Gets or sets the number of records that refreshed a row already waiting for confirmation.</summary>
    public int PocetAktualizovanych { get; set; }

    /// <summary>Gets or sets the number of records ignored because the same record was already processed.</summary>
    public int PocetIgnorovanych { get; set; }

    /// <summary>Gets or sets the number of records with invalid data.</summary>
    public int PocetChyb { get; set; }

    /// <summary>Gets or sets the file-level error (unreadable file, wrong header…) or a summary of the row errors.</summary>
    public string? Chyba { get; set; }

    /// <summary>
    /// Gets or sets what happened to the CSV file: archived, deleted, or left in the input folder.
    /// The text is shown to the operator.
    /// </summary>
    public string? SouborAkce { get; set; }
}

/// <summary>Channels a batch can arrive through. The names are stored in the database and sent in the JSON.</summary>
public enum ImportDavkaTyp
{
    /// <summary>One request of an external system to the public API.</summary>
    API,

    /// <summary>One CSV file from the shared input folder.</summary>
    CSV,
}

/// <summary>Outcomes of a received batch. The names are stored in the database and sent in the JSON.</summary>
public enum ImportDavkaStav
{
    /// <summary>All rows were received without an error.</summary>
    Prijato,

    /// <summary>Some rows were invalid (logged as rows in the state <see cref="ImportStav.Chyba"/>), the rest were received.</summary>
    CastecneChyba,

    /// <summary>The whole batch failed (unreadable file, wrong format…).</summary>
    Chyba,
}
