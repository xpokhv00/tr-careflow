using System.Globalization;
using ClosedXML.Excel;
using CsvHelper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Api.Controllers;

/// <summary>Downloads of the series and patient lists as CSV and Excel files.</summary>
[ApiController]
[Route("api/v1/export")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class ExportController : ControllerBase
{
    private const string CsvContentType = "text/csv";
    private const string XlsxContentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private const string DateFormat = "yyyy-MM-dd";

    private readonly AppDbContext _db;

    /// <summary>Initializes a new instance of the <see cref="ExportController"/> class.</summary>
    /// <param name="db">The database context.</param>
    public ExportController(AppDbContext db)
    {
        ArgumentNullException.ThrowIfNull(db);
        _db = db;
    }

    /// <summary>Exports every series that is not deleted as a CSV file, newest first.</summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The file <c>serie-export-yyyyMMdd.csv</c>.</returns>
    [HttpGet("serie/csv")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [Produces("text/csv")]
    public async Task<IActionResult> ExportSerieCsv(CancellationToken ct)
    {
        List<SerieExportRow> items = await GetSerieExportDataAsync(ct);

        await using var stream = new MemoryStream();
        await using var writer = new StreamWriter(stream);
        await using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);
        await csv.WriteRecordsAsync(items, ct);
        await writer.FlushAsync(ct);

        return File(stream.ToArray(), CsvContentType, ExportFileName("serie", "csv"));
    }

    /// <summary>Exports every series that is not deleted as an Excel workbook, newest first.</summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The file <c>serie-export-yyyyMMdd.xlsx</c>.</returns>
    [HttpGet("serie/xlsx")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [Produces("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")]
    public async Task<IActionResult> ExportSerieXlsx(CancellationToken ct)
    {
        List<SerieExportRow> items = await GetSerieExportDataAsync(ct);

        using var workbook = new XLWorkbook();
        IXLWorksheet worksheet = workbook.Worksheets.Add("Serie");

        worksheet.Cell(1, 1).Value = "SerieID";
        worksheet.Cell(1, 2).Value = "Pacient";
        worksheet.Cell(1, 3).Value = "Nazev";
        worksheet.Cell(1, 4).Value = "CtSimDatum";
        worksheet.Cell(1, 5).Value = "ZahajeniDatum";
        worksheet.Cell(1, 6).Value = "OVS";
        worksheet.Cell(1, 7).Value = "ZakresleniDatum";
        worksheet.Cell(1, 8).Value = "StazeniUzivatel";
        worksheet.Cell(1, 9).Value = "KonturaceUzivatel";
        worksheet.Cell(1, 10).Value = "PlanovaniUzivatel";
        worksheet.Cell(1, 11).Value = "KrokDokonceno";
        worksheet.Cell(1, 12).Value = "Archivovano";
        worksheet.Row(1).Style.Font.Bold = true;

        int row = 2;
        foreach (SerieExportRow item in items)
        {
            worksheet.Cell(row, 1).Value = item.SerieID;
            worksheet.Cell(row, 2).Value = item.PacientJmeno;
            worksheet.Cell(row, 3).Value = item.Nazev;
            worksheet.Cell(row, 4).Value = item.CtSimDatum?.ToString(DateFormat, CultureInfo.InvariantCulture);
            worksheet.Cell(row, 5).Value = item.ZahajeniDatum?.ToString(DateFormat, CultureInfo.InvariantCulture);
            worksheet.Cell(row, 6).Value = item.OVS?.ToString(DateFormat, CultureInfo.InvariantCulture);
            worksheet.Cell(row, 7).Value = item.ZakresleniDatum?.ToString(DateFormat, CultureInfo.InvariantCulture);
            worksheet.Cell(row, 8).Value = item.StazeniUzivatel;
            worksheet.Cell(row, 9).Value = item.KonturaceUzivatel;
            worksheet.Cell(row, 10).Value = item.PlanovaniUzivatel;
            worksheet.Cell(row, 11).Value = item.CompletedSteps;
            worksheet.Cell(row, 12).Value = item.Archivovano;
            row++;
        }

        worksheet.Columns().AdjustToContents();

        await using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return File(stream.ToArray(), XlsxContentType, ExportFileName("serie", "xlsx"));
    }

    /// <summary>Exports every patient as a CSV file, ordered by name.</summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The file <c>pacienti-export-yyyyMMdd.csv</c>.</returns>
    [HttpGet("pacienti/csv")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [Produces("text/csv")]
    public async Task<IActionResult> ExportPacientiCsv(CancellationToken ct)
    {
        List<PacientExportRow> items = await GetPacientiExportDataAsync(ct);

        await using var stream = new MemoryStream();
        await using var writer = new StreamWriter(stream);
        await using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);
        await csv.WriteRecordsAsync(items, ct);
        await writer.FlushAsync(ct);

        return File(stream.ToArray(), CsvContentType, ExportFileName("pacienti", "csv"));
    }

    /// <summary>Exports every patient as an Excel workbook, ordered by name.</summary>
    /// <param name="ct">Token to cancel the operation.</param>
    /// <returns>The file <c>pacienti-export-yyyyMMdd.xlsx</c>.</returns>
    [HttpGet("pacienti/xlsx")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [Produces("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")]
    public async Task<IActionResult> ExportPacientiXlsx(CancellationToken ct)
    {
        List<PacientExportRow> items = await GetPacientiExportDataAsync(ct);

        using var workbook = new XLWorkbook();
        IXLWorksheet worksheet = workbook.Worksheets.Add("Pacienti");

        worksheet.Cell(1, 1).Value = "PacientID";
        worksheet.Cell(1, 2).Value = "Příjmení";
        worksheet.Cell(1, 3).Value = "Jméno";
        worksheet.Cell(1, 4).Value = "Rodné číslo";
        worksheet.Cell(1, 5).Value = "Počet sérií";
        worksheet.Row(1).Style.Font.Bold = true;

        int row = 2;
        foreach (PacientExportRow item in items)
        {
            worksheet.Cell(row, 1).Value = item.PacientID;
            worksheet.Cell(row, 2).Value = item.Prijmeni;
            worksheet.Cell(row, 3).Value = item.Jmeno;
            worksheet.Cell(row, 4).Value = item.RodneCislo;
            worksheet.Cell(row, 5).Value = item.PocetSerii;
            row++;
        }

        worksheet.Columns().AdjustToContents();

        await using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return File(stream.ToArray(), XlsxContentType, ExportFileName("pacienti", "xlsx"));
    }

    private static string ExportFileName(string subject, string extension) =>
        $"{subject}-export-{DateTime.UtcNow.ToString("yyyyMMdd", CultureInfo.InvariantCulture)}.{extension}";

    private async Task<List<PacientExportRow>> GetPacientiExportDataAsync(CancellationToken ct)
    {
        List<Pacient> patients = await _db.Pacienti
            .Include(p => p.Serie)
            .OrderBy(p => p.LastName)
            .ThenBy(p => p.FirstName)
            .ToListAsync(ct);

        return patients.Select(p => new PacientExportRow(
            p.PacientID,
            p.LastName,
            p.FirstName,
            p.RodneCislo,
            p.Serie.Count(s => !s.Odstraneno))).ToList();
    }

    private async Task<List<SerieExportRow>> GetSerieExportDataAsync(CancellationToken ct)
    {
        List<Serie> allSeries = await _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => !s.Odstraneno)
            .OrderByDescending(s => s.VytvorenoDatumCas)
            .ToListAsync(ct);

        return allSeries.Select(s => new SerieExportRow(
            s.SerieID,
            s.Pacient.FullName,
            s.Name,
            s.CtSimDatum,
            s.ZahajeniDatum,
            s.OVS,
            s.EffectiveZakresleniDatum,
            s.StazeniUzivatel?.FullName,
            s.KonturaceUzivatel?.FullName,
            s.PlanovaniUzivatel?.FullName,
            WorkflowMapper.Map(s).CompletedSteps,
            s.Archivovano)).ToList();
    }
}

/// <summary>
/// One row of the series export. The property names are the column headers of the CSV file.
/// </summary>
/// <param name="SerieID">The identifier of the series.</param>
/// <param name="PacientJmeno">The surname and first name of the patient.</param>
/// <param name="Nazev">The name of the series.</param>
/// <param name="CtSimDatum">The date of the CT simulation.</param>
/// <param name="ZahajeniDatum">The date when the treatment starts.</param>
/// <param name="OVS">The planning deadline: the last working day before the treatment start.</param>
/// <param name="ZakresleniDatum">The date when the contours were drawn, or the day of the contouring when only that is recorded.</param>
/// <param name="StazeniUzivatel">The name of the physicist who downloaded the data.</param>
/// <param name="KonturaceUzivatel">The name of the doctor who contours the series.</param>
/// <param name="PlanovaniUzivatel">The name of the physicist who plans the series.</param>
/// <param name="CompletedSteps">The number of finished workflow stages (0 to 4).</param>
/// <param name="Archivovano">Whether the series is archived.</param>
public record SerieExportRow(
    int SerieID,
    string PacientJmeno,
    string Nazev,
    DateOnly? CtSimDatum,
    DateOnly? ZahajeniDatum,
    DateOnly? OVS,
    DateOnly? ZakresleniDatum,
    string? StazeniUzivatel,
    string? KonturaceUzivatel,
    string? PlanovaniUzivatel,
    int CompletedSteps,
    bool Archivovano);

/// <summary>
/// One row of the patient export. The property names are the column headers of the CSV file.
/// </summary>
/// <param name="PacientID">The identifier of the patient.</param>
/// <param name="Prijmeni">The surname.</param>
/// <param name="Jmeno">The first name.</param>
/// <param name="RodneCislo">The national birth number.</param>
/// <param name="PocetSerii">The number of series of the patient that are not deleted.</param>
public record PacientExportRow(
    int PacientID,
    string Prijmeni,
    string Jmeno,
    string RodneCislo,
    int PocetSerii);
