using System.Security.Cryptography;
using System.Text;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Services;

/// <summary>Settings for the CSV batch import (appsettings section "Import:Csv").</summary>
public class CsvImportOptions
{
    public const string Section = "Import:Csv";

    public bool Povoleno { get; set; } = true;
    /// <summary>Shared folder where external systems drop CSV files. Relative paths are relative to the app folder.</summary>
    public string VstupniSlozka { get; set; } = "import/vstup";
    /// <summary>Where successfully read files are moved (when <see cref="PoZpracovani"/> = "Archivovat").</summary>
    public string ArchivniSlozka { get; set; } = "import/archiv";
    /// <summary>"Archivovat" (move to the archive folder) or "Smazat" (delete) after a successful read.</summary>
    public string PoZpracovani { get; set; } = "Archivovat";
    public int IntervalSekund { get; set; } = 30;
    /// <summary>Source system name written to the import log.</summary>
    public string Zdroj { get; set; } = "CSV";
}

/// <summary>
/// Checks the shared input folder at a configured interval and reads new CSV batch files into
/// the import inbox (nothing is created until an operator confirms it).
/// <list type="bullet">
/// <item>Successfully read file → moved to the archive folder or deleted, per configuration.</item>
/// <item>File with any error → left in the input folder (never deleted automatically) and logged once;
///   it is read again when its content changes or when the operator asks for a re-read.</item>
/// <item>A file whose content was already read (same SHA-256) is never imported twice — also across restarts,
///   because the hashes are stored in the ImportDavka table.</item>
/// </list>
/// </summary>
public class CsvImportService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<CsvImportService> _logger;
    private readonly CsvImportOptions _options;
    private readonly string _vstup;
    private readonly string _archiv;

    public CsvImportService(
        IServiceScopeFactory scopeFactory,
        ILogger<CsvImportService> logger,
        IOptions<CsvImportOptions> options,
        IHostEnvironment env)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
        _options = options.Value;
        _vstup = Path.GetFullPath(Path.Combine(env.ContentRootPath, _options.VstupniSlozka));
        _archiv = Path.GetFullPath(Path.Combine(env.ContentRootPath, _options.ArchivniSlozka));
    }

    private bool Smazat => string.Equals(_options.PoZpracovani, "Smazat", StringComparison.OrdinalIgnoreCase);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_options.Povoleno)
        {
            _logger.LogInformation("CSV import is disabled (Import:Csv:Povoleno = false)");
            return;
        }

        Directory.CreateDirectory(_vstup);
        if (!Smazat) Directory.CreateDirectory(_archiv);
        _logger.LogInformation("CSV import watching {Folder} every {Interval}s, after success: {Action}",
            _vstup, _options.IntervalSekund, Smazat ? "delete" : $"archive to {_archiv}");

        var interval = TimeSpan.FromSeconds(Math.Max(5, _options.IntervalSekund));
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ZkontrolovatSlozkuAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "CSV import check failed");
            }

            await Task.Delay(interval, stoppingToken);
        }
    }

    private async Task ZkontrolovatSlozkuAsync(CancellationToken ct)
    {
        var soubory = Directory.EnumerateFiles(_vstup, "*.csv", SearchOption.TopDirectoryOnly)
            .OrderBy(f => File.GetLastWriteTimeUtc(f))
            .ToList();

        foreach (var soubor in soubory)
        {
            ct.ThrowIfCancellationRequested();
            await ZpracovatSouborAsync(soubor, ct);
        }
    }

    private async Task ZpracovatSouborAsync(string soubor, CancellationToken ct)
    {
        var nazev = Path.GetFileName(soubor);

        byte[] obsah;
        try
        {
            // Exclusive read: if the external system is still writing the file, skip it this round.
            await using var fs = new FileStream(soubor, FileMode.Open, FileAccess.Read, FileShare.None);
            using var ms = new MemoryStream();
            await fs.CopyToAsync(ms, ct);
            obsah = ms.ToArray();
        }
        catch (IOException)
        {
            _logger.LogDebug("CSV {File} is locked, will retry next round", nazev);
            return;
        }

        var hash = Convert.ToHexString(SHA256.HashData(obsah)).ToLowerInvariant();

        await using var scope = _scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var sender = scope.ServiceProvider.GetRequiredService<ISender>();

        // Already read this exact content?
        var drivejsi = await db.ImportDavky
            .Where(d => d.Typ == "CSV" && d.HashSouboru == hash)
            .OrderByDescending(d => d.ImportDavkaID)
            .FirstOrDefaultAsync(ct);
        if (drivejsi is not null)
        {
            if (drivejsi.Stav == ImportDavkaStav.Prijato)
            {
                // Read successfully before but the file is still here (e.g. app stopped before the move,
                // or the same file was dropped again) — finish the file handling without importing again.
                drivejsi.SouborAkce = DokoncitSoubor(soubor, nazev) + " (obsah již byl dříve načten)";
                await db.SaveChangesAsync(ct);
            }
            // Failed before and unchanged: leave it alone until it is fixed or a re-read is requested.
            return;
        }

        string text;
        try
        {
            text = new UTF8Encoding(false, throwOnInvalidBytes: true).GetString(obsah);
        }
        catch (DecoderFallbackException)
        {
            await sender.Send(new ZalogovatChybnouDavkuCommand(_options.Zdroj, "CSV", nazev, hash,
                "Soubor není v kódování UTF-8"), ct);
            _logger.LogWarning("CSV {File} rejected: not UTF-8, left in input folder", nazev);
            return;
        }

        var (polozky, chyba) = ImportParsing.ParseCsv(text);
        if (chyba is not null)
        {
            await sender.Send(new ZalogovatChybnouDavkuCommand(_options.Zdroj, "CSV", nazev, hash, chyba), ct);
            _logger.LogWarning("CSV {File} rejected: {Error}, left in input folder", nazev, chyba);
            return;
        }

        var vysledek = await sender.Send(new PrijmoutImportCommand(_options.Zdroj, nazev, polozky, "CSV", hash), ct);

        var davka = await db.ImportDavky.FirstAsync(d => d.ImportDavkaID == vysledek.ImportDavkaID, ct);
        if (vysledek.Chybne == 0)
        {
            davka.SouborAkce = DokoncitSoubor(soubor, nazev);
        }
        else
        {
            // Spec: a file that was not processed successfully must not be removed automatically.
            davka.SouborAkce = $"Ponechán ve vstupní složce kvůli chybám ({_vstup})";
        }
        await db.SaveChangesAsync(ct);

        _logger.LogInformation("CSV {File}: {New} new, {Updated} updated, {Ignored} ignored, {Errors} errors — {Action}",
            nazev, vysledek.Prijato, vysledek.Aktualizovano, vysledek.Ignorovano, vysledek.Chybne, davka.SouborAkce);
    }

    /// <summary>Deletes or archives a successfully read file. Returns a description for the log.</summary>
    private string DokoncitSoubor(string soubor, string nazev)
    {
        try
        {
            if (Smazat)
            {
                File.Delete(soubor);
                return "Smazán ze vstupní složky";
            }

            var cil = Path.Combine(_archiv, nazev);
            if (File.Exists(cil))
                cil = Path.Combine(_archiv,
                    $"{Path.GetFileNameWithoutExtension(nazev)}_{DateTime.Now:yyyyMMdd-HHmmss}{Path.GetExtension(nazev)}");
            File.Move(soubor, cil);
            return $"Přesunut do archivu: {cil}";
        }
        catch (Exception ex)
        {
            // Data is already in the inbox; the file is finished on the next round (hash match).
            _logger.LogWarning(ex, "Could not move/delete CSV {File}", nazev);
            return $"Nepodařilo se přesunout/smazat soubor: {ex.Message}";
        }
    }
}
