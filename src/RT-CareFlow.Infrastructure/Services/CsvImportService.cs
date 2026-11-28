using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Services;

/// <summary>
/// Settings for the CSV batch import (configuration section <c>Import:Csv</c>).
/// The property names are Czech because they are the keys of the configuration file.
/// </summary>
public class CsvImportOptions
{
    /// <summary>Name of the configuration section.</summary>
    public const string Section = "Import:Csv";

    /// <summary>Gets or sets a value indicating whether the input folder is watched at all.</summary>
    public bool Povoleno { get; set; } = true;

    /// <summary>
    /// Gets or sets the shared folder where external systems drop CSV files.
    /// A relative path is resolved against the application folder.
    /// </summary>
    public string VstupniSlozka { get; set; } = "import/vstup";

    /// <summary>
    /// Gets or sets the folder that successfully read files are moved to (when <see cref="PoZpracovani"/> is "Archivovat").
    /// A relative path is resolved against the application folder.
    /// </summary>
    public string ArchivniSlozka { get; set; } = "import/archiv";

    /// <summary>
    /// Gets or sets what happens to a file after a successful read: "Archivovat" (move it to the archive folder)
    /// or "Smazat" (delete it).
    /// </summary>
    public string PoZpracovani { get; set; } = "Archivovat";

    /// <summary>Gets or sets the number of seconds between two checks of the input folder; at least 5.</summary>
    public int IntervalSekund { get; set; } = 30;

    /// <summary>Gets or sets the source system name written to the import log.</summary>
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
/// <example>
/// <code>
/// services.Configure&lt;CsvImportOptions&gt;(configuration.GetSection(CsvImportOptions.Section));
/// services.AddHostedService&lt;CsvImportService&gt;();
/// </code>
/// </example>
public class CsvImportService : BackgroundService
{
    private const string DeleteAfterProcessing = "Smazat";
    private const int MinIntervalSeconds = 5;

    private static readonly UTF8Encoding s_strictUtf8 = new(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<CsvImportService> _logger;
    private readonly CsvImportOptions _options;
    private readonly string _inputFolder;
    private readonly string _archiveFolder;

    /// <summary>Initializes a new instance of the <see cref="CsvImportService"/> class.</summary>
    /// <param name="scopeFactory">Creates the service scope in which each file is processed.</param>
    /// <param name="logger">The logger.</param>
    /// <param name="options">The CSV import settings.</param>
    /// <param name="env">The hosting environment; relative folders are resolved against its content root.</param>
    public CsvImportService(
        IServiceScopeFactory scopeFactory,
        ILogger<CsvImportService> logger,
        IOptions<CsvImportOptions> options,
        IHostEnvironment env)
    {
        ArgumentNullException.ThrowIfNull(scopeFactory);
        ArgumentNullException.ThrowIfNull(logger);
        ArgumentNullException.ThrowIfNull(options);
        ArgumentNullException.ThrowIfNull(env);

        _scopeFactory = scopeFactory;
        _logger = logger;
        _options = options.Value;
        _inputFolder = Path.GetFullPath(Path.Combine(env.ContentRootPath, _options.VstupniSlozka));
        _archiveFolder = Path.GetFullPath(Path.Combine(env.ContentRootPath, _options.ArchivniSlozka));
    }

    private bool DeletesProcessedFiles => string.Equals(_options.PoZpracovani, DeleteAfterProcessing, StringComparison.OrdinalIgnoreCase);

    /// <inheritdoc />
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!_options.Povoleno)
        {
            _logger.LogInformation("CSV import is disabled (Import:Csv:Povoleno = false)");
            return;
        }

        Directory.CreateDirectory(_inputFolder);
        if (!DeletesProcessedFiles)
        {
            Directory.CreateDirectory(_archiveFolder);
        }

        _logger.LogInformation(
            "CSV import watching {Folder} every {Interval}s, after success: {Action}",
            _inputFolder,
            _options.IntervalSekund,
            DeletesProcessedFiles ? "delete" : $"archive to {_archiveFolder}");

        TimeSpan interval = TimeSpan.FromSeconds(Math.Max(MinIntervalSeconds, _options.IntervalSekund));
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CheckFolderAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "CSV import check failed");
            }

            await Task.Delay(interval, stoppingToken);
        }
    }

    private async Task CheckFolderAsync(CancellationToken ct)
    {
        List<string> paths = Directory.EnumerateFiles(_inputFolder, "*.csv", SearchOption.TopDirectoryOnly)
            .OrderBy(path => File.GetLastWriteTimeUtc(path))
            .ToList();

        foreach (string path in paths)
        {
            ct.ThrowIfCancellationRequested();
            await ProcessFileAsync(path, ct);
        }
    }

    private async Task ProcessFileAsync(string path, CancellationToken ct)
    {
        string fileName = Path.GetFileName(path);

        byte[] content;
        try
        {
            // Exclusive read: if the external system is still writing the file, skip it this round.
            await using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.None);
            using var buffer = new MemoryStream();
            await file.CopyToAsync(buffer, ct);
            content = buffer.ToArray();
        }
        catch (IOException)
        {
            _logger.LogDebug("CSV {File} is locked, will retry next round", fileName);
            return;
        }

        string hash = Convert.ToHexString(SHA256.HashData(content)).ToLowerInvariant();

        await using AsyncServiceScope scope = _scopeFactory.CreateAsyncScope();
        AppDbContext db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        ISender sender = scope.ServiceProvider.GetRequiredService<ISender>();

        // Already read this exact content?
        ImportDavka? previousBatch = await db.ImportDavky
            .Where(d => d.Typ == ImportDavkaTyp.CSV && d.HashSouboru == hash)
            .OrderByDescending(d => d.ImportDavkaID)
            .FirstOrDefaultAsync(ct);
        if (previousBatch is not null)
        {
            if (previousBatch.Stav == ImportDavkaStav.Prijato)
            {
                // Read successfully before but the file is still here (e.g. app stopped before the move,
                // or the same file was dropped again) — finish the file handling without importing again.
                previousBatch.SouborAkce = FinishFile(path, fileName) + " (obsah již byl dříve načten)";
                await db.SaveChangesAsync(ct);
            }

            // Failed before and unchanged: leave it alone until it is fixed or a re-read is requested.
            return;
        }

        string text;
        try
        {
            text = s_strictUtf8.GetString(content);
        }
        catch (DecoderFallbackException)
        {
            await sender.Send(
                new ZalogovatChybnouDavkuCommand(_options.Zdroj, ImportDavkaTyp.CSV, fileName, hash, "Soubor není v kódování UTF-8"),
                ct);
            _logger.LogWarning("CSV {File} rejected: not UTF-8, left in input folder", fileName);
            return;
        }

        (List<ImportPacientItem> items, string? fileError) = ImportParsing.ParseCsv(text);
        if (fileError is not null)
        {
            await sender.Send(new ZalogovatChybnouDavkuCommand(_options.Zdroj, ImportDavkaTyp.CSV, fileName, hash, fileError), ct);
            _logger.LogWarning("CSV {File} rejected: {Error}, left in input folder", fileName, fileError);
            return;
        }

        ImportPrijemDto receipt = await sender.Send(new PrijmoutImportCommand(_options.Zdroj, fileName, items, ImportDavkaTyp.CSV, hash), ct);

        ImportDavka batch = await db.ImportDavky.FirstAsync(d => d.ImportDavkaID == receipt.ImportDavkaID, ct);
        if (receipt.Chybne == 0)
        {
            batch.SouborAkce = FinishFile(path, fileName);
        }
        else
        {
            // Spec: a file that was not processed successfully must not be removed automatically.
            batch.SouborAkce = $"Ponechán ve vstupní složce kvůli chybám ({_inputFolder})";
        }

        await db.SaveChangesAsync(ct);

        _logger.LogInformation(
            "CSV {File}: {New} new, {Updated} updated, {Ignored} ignored, {Errors} errors — {Action}",
            fileName,
            receipt.Prijato,
            receipt.Aktualizovano,
            receipt.Ignorovano,
            receipt.Chybne,
            batch.SouborAkce);
    }

    /// <summary>Deletes or archives a successfully read file. Returns a description for the log.</summary>
    private string FinishFile(string path, string fileName)
    {
        try
        {
            if (DeletesProcessedFiles)
            {
                File.Delete(path);
                return "Smazán ze vstupní složky";
            }

            string destination = Path.Combine(_archiveFolder, fileName);
            if (File.Exists(destination))
            {
                // Keep the file archived earlier under the same name: the new one gets a timestamp suffix.
                string timestamp = DateTime.Now.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);
                destination = Path.Combine(
                    _archiveFolder,
                    $"{Path.GetFileNameWithoutExtension(fileName)}_{timestamp}{Path.GetExtension(fileName)}");
            }

            File.Move(path, destination);
            return $"Přesunut do archivu: {destination}";
        }
        catch (Exception ex)
        {
            // Data is already in the inbox; the file is finished on the next round (hash match).
            _logger.LogWarning(ex, "Could not move/delete CSV {File}", fileName);
            return $"Nepodařilo se přesunout/smazat soubor: {ex.Message}";
        }
    }
}
