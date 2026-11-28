using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Mapping;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Infrastructure.Persistence;
using CsvHelper;
using ClosedXML.Excel;
using System.Globalization;

namespace RT_CareFlow.Api.Controllers;

[ApiController]
[Route("api/v1/export")]
[Authorize]
[ApiExplorerSettings(GroupName = "internal")]
public class ExportController : ControllerBase
{
    private readonly AppDbContext _db;

    public ExportController(AppDbContext db) => _db = db;

    [HttpGet("serie/csv")]
    public async Task<IActionResult> ExportSerieCsv(CancellationToken ct)
    {
        var items = await GetSerieExportDataAsync(ct);

        await using var ms = new MemoryStream();
        await using var writer = new StreamWriter(ms);
        await using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);
        await csv.WriteRecordsAsync(items, ct);
        await writer.FlushAsync(ct);

        return File(ms.ToArray(), "text/csv", $"serie-export-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("serie/xlsx")]
    public async Task<IActionResult> ExportSerieXlsx(CancellationToken ct)
    {
        var items = await GetSerieExportDataAsync(ct);

        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add("Serie");

        ws.Cell(1, 1).Value = "SerieID";
        ws.Cell(1, 2).Value = "Pacient";
        ws.Cell(1, 3).Value = "Nazev";
        ws.Cell(1, 4).Value = "CtSimDatum";
        ws.Cell(1, 5).Value = "ZahajeniDatum";
        ws.Cell(1, 6).Value = "OVS";
        ws.Cell(1, 7).Value = "ZakresleniDatum";
        ws.Cell(1, 8).Value = "StazeniUzivatel";
        ws.Cell(1, 9).Value = "KonturaceUzivatel";
        ws.Cell(1, 10).Value = "PlanovaniUzivatel";
        ws.Cell(1, 11).Value = "KrokDokonceno";
        ws.Cell(1, 12).Value = "Archivovano";
        ws.Row(1).Style.Font.Bold = true;

        int row = 2;
        foreach (var item in items)
        {
            ws.Cell(row, 1).Value = item.SerieID;
            ws.Cell(row, 2).Value = item.PacientJmeno;
            ws.Cell(row, 3).Value = item.Nazev;
            ws.Cell(row, 4).Value = item.CtSimDatum?.ToString("yyyy-MM-dd");
            ws.Cell(row, 5).Value = item.ZahajeniDatum?.ToString("yyyy-MM-dd");
            ws.Cell(row, 6).Value = item.OVS?.ToString("yyyy-MM-dd");
            ws.Cell(row, 7).Value = item.ZakresleniDatum?.ToString("yyyy-MM-dd");
            ws.Cell(row, 8).Value = item.StazeniUzivatel;
            ws.Cell(row, 9).Value = item.KonturaceUzivatel;
            ws.Cell(row, 10).Value = item.PlanovaniUzivatel;
            ws.Cell(row, 11).Value = item.CompletedSteps;
            ws.Cell(row, 12).Value = item.Archivovano;
            row++;
        }

        ws.Columns().AdjustToContents();

        await using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"serie-export-{DateTime.UtcNow:yyyyMMdd}.xlsx");
    }

    [HttpGet("pacienti/csv")]
    public async Task<IActionResult> ExportPacientiCsv(CancellationToken ct)
    {
        var items = await GetPacientiExportDataAsync(ct);

        await using var ms = new MemoryStream();
        await using var writer = new StreamWriter(ms);
        await using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);
        await csv.WriteRecordsAsync(items, ct);
        await writer.FlushAsync(ct);

        return File(ms.ToArray(), "text/csv", $"pacienti-export-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    [HttpGet("pacienti/xlsx")]
    public async Task<IActionResult> ExportPacientiXlsx(CancellationToken ct)
    {
        var items = await GetPacientiExportDataAsync(ct);

        using var wb = new XLWorkbook();
        var ws = wb.Worksheets.Add("Pacienti");

        ws.Cell(1, 1).Value = "PacientID";
        ws.Cell(1, 2).Value = "Příjmení";
        ws.Cell(1, 3).Value = "Jméno";
        ws.Cell(1, 4).Value = "Rodné číslo";
        ws.Cell(1, 5).Value = "Počet sérií";
        ws.Row(1).Style.Font.Bold = true;

        int row = 2;
        foreach (var item in items)
        {
            ws.Cell(row, 1).Value = item.PacientID;
            ws.Cell(row, 2).Value = item.Prijmeni;
            ws.Cell(row, 3).Value = item.Jmeno;
            ws.Cell(row, 4).Value = item.RodneCislo;
            ws.Cell(row, 5).Value = item.PocetSerii;
            row++;
        }

        ws.Columns().AdjustToContents();

        await using var ms = new MemoryStream();
        wb.SaveAs(ms);
        return File(ms.ToArray(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"pacienti-export-{DateTime.UtcNow:yyyyMMdd}.xlsx");
    }

    private async Task<List<PacientExportRow>> GetPacientiExportDataAsync(CancellationToken ct)
    {
        var pacienti = await _db.Pacienti
            .Include(p => p.Serie)
            .OrderBy(p => p.LastName).ThenBy(p => p.FirstName)
            .ToListAsync(ct);

        return pacienti.Select(p => new PacientExportRow(
            p.PacientID, p.LastName, p.FirstName, p.RodneCislo,
            p.Serie.Count(s => !s.Odstraneno)
        )).ToList();
    }

    private async Task<List<SerieExportRow>> GetSerieExportDataAsync(CancellationToken ct)
    {
        var series = await _db.Serie
            .Include(s => s.Pacient)
            .Include(s => s.StazeniUzivatel)
            .Include(s => s.KonturaceUzivatel)
            .Include(s => s.PlanovaniUzivatel)
            .Where(s => !s.Odstraneno)
            .OrderByDescending(s => s.VytvorenoDatumCas)
            .ToListAsync(ct);

        return series.Select(s => new SerieExportRow(
            s.SerieID, s.Pacient.FullName, s.Name,
            s.CtSimDatum, s.ZahajeniDatum, s.OVS, s.EffectiveZakresleniDatum,
            s.StazeniUzivatel?.FullName,
            s.KonturaceUzivatel?.FullName,
            s.PlanovaniUzivatel?.FullName,
            RT_CareFlow.Application.Mapping.WorkflowMapper.Map(s).CompletedSteps,
            s.Archivovano
        )).ToList();
    }
}

public record SerieExportRow(
    int SerieID, string PacientJmeno, string Nazev,
    DateOnly? CtSimDatum, DateOnly? ZahajeniDatum, DateOnly? OVS, DateOnly? ZakresleniDatum,
    string? StazeniUzivatel, string? KonturaceUzivatel, string? PlanovaniUzivatel,
    int CompletedSteps, bool Archivovano);

public record PacientExportRow(
    int PacientID, string Prijmeni, string Jmeno, string RodneCislo, int PocetSerii);
