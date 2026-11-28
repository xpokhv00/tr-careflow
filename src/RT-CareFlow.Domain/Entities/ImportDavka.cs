namespace RT_CareFlow.Domain.Entities;

/// <summary>
/// One received batch: a CSV file from the shared folder or one API request.
/// History of receiving data from external systems (when, from whom, which batch, result, error).
/// </summary>
public class ImportDavka
{
    public int ImportDavkaID { get; set; }

    /// <summary>Source system — API key name (e.g. "ARIA") or "CSV".</summary>
    public string Zdroj { get; set; } = default!;
    /// <summary>"API" or "CSV".</summary>
    public string Typ { get; set; } = default!;
    /// <summary>Batch/request identifier — file name or X-Request-Id.</summary>
    public string DavkaID { get; set; } = default!;
    /// <summary>SHA-256 of the CSV file — recognises a file that was already read. Null for API.</summary>
    public string? HashSouboru { get; set; }

    public DateTime PrijatoDatumCas { get; set; }
    public string Stav { get; set; } = ImportDavkaStav.Prijato;

    public int PocetZaznamu { get; set; }
    public int PocetNovych { get; set; }
    public int PocetAktualizovanych { get; set; }
    public int PocetIgnorovanych { get; set; }
    public int PocetChyb { get; set; }

    /// <summary>File-level error (unreadable file, wrong header…) or a summary of row errors.</summary>
    public string? Chyba { get; set; }
    /// <summary>What happened to the CSV file: archived to …, deleted, or left in the input folder.</summary>
    public string? SouborAkce { get; set; }
}

public static class ImportDavkaStav
{
    /// <summary>All rows received fine.</summary>
    public const string Prijato = "Prijato";
    /// <summary>Some rows were invalid (logged as Chyba rows), the rest were received.</summary>
    public const string CastecneChyba = "CastecneChyba";
    /// <summary>Whole batch failed (unreadable file, wrong format…).</summary>
    public const string Chyba = "Chyba";
}
