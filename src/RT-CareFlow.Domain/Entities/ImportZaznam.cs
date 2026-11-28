namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// One patient/serie record received from an external system (API or CSV batch).
/// Serves both as the "inbox" waiting for operator confirmation and as the processing log.
/// </summary>
public class ImportZaznam
{
    public int ImportZaznamID { get; set; }

    /// <summary>Source system, e.g. the API key name ("ARIA") or "CSV".</summary>
    public string Zdroj { get; set; } = default!;
    /// <summary>Batch or request identifier (file name, X-Request-Id header, or generated).</summary>
    public string DavkaID { get; set; } = default!;
    /// <summary>The batch (file / API request) this row last arrived in.</summary>
    public int? ImportDavkaID { get; set; }

    public string RodneCislo { get; set; } = default!;
    public string LastName { get; set; } = default!;
    public string FirstName { get; set; } = default!;
    public string CourseId { get; set; } = default!;
    public DateOnly? CtSimDatum { get; set; }

    public string Stav { get; set; } = ImportStav.Prijato;
    public string? Vysledek { get; set; }

    public DateTime PrijatoDatumCas { get; set; }
    public DateTime? ZpracovanoDatumCas { get; set; }
    public string? ZpracovalKym { get; set; }

    public int? PacientID { get; set; }
    public int? SerieID { get; set; }

    /// <summary>Raw received data, kept for audit and re-processing.</summary>
    public string Payload { get; set; } = default!;
}

public static class ImportStav
{
    /// <summary>Received, waiting for operator confirmation.</summary>
    public const string Prijato = "Prijato";
    /// <summary>Confirmed and processed — patient and/or serie created.</summary>
    public const string Zpracovano = "Zpracovano";
    /// <summary>Confirmed, but the serie already existed — nothing created.</summary>
    public const string Duplicita = "Duplicita";
    /// <summary>Rejected by the operator.</summary>
    public const string Zamitnuto = "Zamitnuto";
    /// <summary>Invalid data or processing failed — can be retried.</summary>
    public const string Chyba = "Chyba";
}
