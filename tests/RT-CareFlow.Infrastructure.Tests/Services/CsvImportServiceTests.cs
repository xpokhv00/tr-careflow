using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Services;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Services;

[TestFixture]
public class CsvImportServiceTests
{
    private const string InputFolderName = "vstup";
    private const string ArchiveFolderName = "archiv";
    private const string FileName = "pacienti-2026-11-28.csv";
    private const string Header = "PatientId;LastName;FirstName;CourseId;CtSimDate";
    private const string ValidCsv = Header + "\n9001011234;Novák;Jan;C2.1;2026-11-30\n8552035678;Svobodová;Marie;C1.1;01.12.2026\n";
    private const string CsvWithInvalidRow = Header + "\n9001011234;Novák;Jan;C2.1;2026-11-30\n90010112;Dvořák;Karel;C1.1;\n";
    private const string CsvWithWrongHeader = "RodneCislo;Prijmeni;Jmeno\n9001011234;Novák;Jan\n";

    private static readonly TimeSpan s_hangGuard = TimeSpan.FromSeconds(30);

    private TestDatabase _database = null!;
    private string _root = null!;
    private string _inputFolder = null!;
    private string _archiveFolder = null!;

    [SetUp]
    public void SetUp()
    {
        _database = new TestDatabase();
        _root = Directory.CreateTempSubdirectory("rt-careflow-csv-import-tests-").FullName;
        _inputFolder = Path.Combine(_root, InputFolderName);
        _archiveFolder = Path.Combine(_root, ArchiveFolderName);
        Directory.CreateDirectory(_inputFolder);
    }

    [TearDown]
    public void TearDown() => Directory.Delete(_root, recursive: true);

    [Test]
    public async Task ExecuteAsync_ValidFile_StoresItsRecordsAsRowsWaitingForConfirmation()
    {
        DropFile(FileName, ValidCsv);

        await RunOneFolderCheckAsync(ImportOptions());

        await using AppDbContext db = _database.CreateContext();
        List<ImportZaznam> rows = await db.ImportZaznamy.OrderBy(row => row.ImportZaznamID).ToListAsync();
        rows.Should().BeEquivalentTo(
            [
                new { RodneCislo = "9001011234", LastName = "Novák", CourseId = "C2.1", CtSimDatum = new DateOnly(2026, 11, 30), Stav = ImportStav.Prijato, Zdroj = "CSV", DavkaID = FileName },
                new { RodneCislo = "8552035678", LastName = "Svobodová", CourseId = "C1.1", CtSimDatum = new DateOnly(2026, 12, 1), Stav = ImportStav.Prijato, Zdroj = "CSV", DavkaID = FileName },
            ],
            options => options.WithStrictOrdering());
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task ExecuteAsync_ValidFile_LogsTheBatchWithTheHashOfTheFile()
    {
        DropFile(FileName, ValidCsv);

        await RunOneFolderCheckAsync(ImportOptions());

        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).Should().BeEquivalentTo(new
        {
            Zdroj = "CSV",
            Typ = ImportDavkaTyp.CSV,
            DavkaID = FileName,
            HashSouboru = HashOf(ValidCsv),
            Stav = ImportDavkaStav.Prijato,
            PocetZaznamu = 2,
            PocetNovych = 2,
            PocetChyb = 0,
        });
    }

    [Test]
    public async Task ExecuteAsync_ValidFile_IsMovedToTheArchiveFolder()
    {
        DropFile(FileName, ValidCsv);

        await RunOneFolderCheckAsync(ImportOptions());

        string archivedPath = Path.Combine(_archiveFolder, FileName);
        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeFalse();
        File.ReadAllText(archivedPath).Should().Be(ValidCsv);
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).SouborAkce.Should().Be($"Přesunut do archivu: {archivedPath}");
    }

    [TestCase("Smazat")]
    [TestCase("smazat")]
    public async Task ExecuteAsync_ValidFileWhenDeletingIsConfigured_IsDeletedInsteadOfArchived(string afterProcessing)
    {
        DropFile(FileName, ValidCsv);

        await RunOneFolderCheckAsync(ImportOptions(afterProcessing));

        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeFalse();
        Directory.Exists(_archiveFolder).Should().BeFalse();
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).SouborAkce.Should().Be("Smazán ze vstupní složky");
        (await db.ImportZaznamy.CountAsync()).Should().Be(2);
    }

    [Test]
    public async Task ExecuteAsync_FileWithInvalidRecord_ReceivesTheValidOnesAndStaysInTheInputFolder()
    {
        DropFile(FileName, CsvWithInvalidRow);

        await RunOneFolderCheckAsync(ImportOptions());

        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeTrue();
        File.Exists(Path.Combine(_archiveFolder, FileName)).Should().BeFalse();
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).Should().BeEquivalentTo(new
        {
            Stav = ImportDavkaStav.CastecneChyba,
            PocetNovych = 1,
            PocetChyb = 1,
            SouborAkce = $"Ponechán ve vstupní složce kvůli chybám ({_inputFolder})",
        });
        List<ImportStav> states = await db.ImportZaznamy.OrderBy(row => row.ImportZaznamID).Select(row => row.Stav).ToListAsync();
        states.Should().Equal(ImportStav.Prijato, ImportStav.Chyba);
    }

    [Test]
    public async Task ExecuteAsync_FileWithWrongHeader_IsLoggedAsFailedBatchAndStaysInTheInputFolder()
    {
        DropFile(FileName, CsvWithWrongHeader);

        await RunOneFolderCheckAsync(ImportOptions());

        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeTrue();
        await using AppDbContext db = _database.CreateContext();
        ImportDavka batch = await db.ImportDavky.SingleAsync();
        batch.Should().BeEquivalentTo(new { Typ = ImportDavkaTyp.CSV, DavkaID = FileName, HashSouboru = HashOf(CsvWithWrongHeader), Stav = ImportDavkaStav.Chyba });
        batch.Chyba.Should().StartWith("V hlavičce chybí sloupce: PatientId, LastName, FirstName, CourseId, CtSimDate");
        (await db.ImportZaznamy.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task ExecuteAsync_FileThatIsNotUtf8_IsLoggedAsFailedBatchAndStaysInTheInputFolder()
    {
        byte[] windows1250Content = [.. Encoding.ASCII.GetBytes(Header + "\n9001011234;Nov"), 0xE1, .. Encoding.ASCII.GetBytes("k;Jan;C2.1;2026-11-30\n")];
        File.WriteAllBytes(Path.Combine(_inputFolder, FileName), windows1250Content);

        await RunOneFolderCheckAsync(ImportOptions());

        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeTrue();
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).Should().BeEquivalentTo(new { Stav = ImportDavkaStav.Chyba, Chyba = "Soubor není v kódování UTF-8" });
        (await db.ImportZaznamy.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task ExecuteAsync_FileSavedWithByteOrderMark_IsReadLikeAnyOther()
    {
        File.WriteAllText(Path.Combine(_inputFolder, FileName), ValidCsv, new UTF8Encoding(encoderShouldEmitUTF8Identifier: true));

        await RunOneFolderCheckAsync(ImportOptions());

        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).Stav.Should().Be(ImportDavkaStav.Prijato);
        (await db.ImportZaznamy.CountAsync()).Should().Be(2);
    }

    [Test]
    public async Task ExecuteAsync_FailedFileThatHasNotChanged_IsNotLoggedAgain()
    {
        DropFile(FileName, CsvWithWrongHeader);
        await _database.SeedAsync(TestData.ImportBatch(ImportDavkaTyp.CSV, ImportDavkaStav.Chyba, HashOf(CsvWithWrongHeader), batchName: FileName, error: "V hlavičce chybí sloupce"));

        await RunOneFolderCheckAsync(ImportOptions());

        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeTrue();
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.CountAsync()).Should().Be(1);
    }

    [Test]
    public async Task ExecuteAsync_FileWhoseContentWasAlreadyRead_IsArchivedWithoutBeingImportedAgain()
    {
        DropFile(FileName, ValidCsv);
        await _database.SeedAsync(TestData.ImportBatch(ImportDavkaTyp.CSV, ImportDavkaStav.Prijato, HashOf(ValidCsv), batchName: FileName));

        await RunOneFolderCheckAsync(ImportOptions());

        string archivedPath = Path.Combine(_archiveFolder, FileName);
        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeFalse();
        File.Exists(archivedPath).Should().BeTrue();
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).SouborAkce.Should().Be($"Přesunut do archivu: {archivedPath} (obsah již byl dříve načten)");
        (await db.ImportZaznamy.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task ExecuteAsync_FailedFileAfterRereadWasRequested_IsReadAgain()
    {
        DropFile(FileName, ValidCsv);
        await _database.SeedAsync(TestData.ImportBatch(ImportDavkaTyp.CSV, ImportDavkaStav.Chyba, fileHash: null, batchName: FileName, error: "Chyba při čtení"));

        await RunOneFolderCheckAsync(ImportOptions());

        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.CountAsync()).Should().Be(2);
        (await db.ImportZaznamy.CountAsync()).Should().Be(2);
    }

    [Test]
    public async Task ExecuteAsync_FilesOfOtherTypesInTheFolder_AreLeftAlone()
    {
        DropFile(FileName, ValidCsv);
        DropFile("README.txt", ValidCsv);

        await RunOneFolderCheckAsync(ImportOptions());

        File.Exists(Path.Combine(_inputFolder, "README.txt")).Should().BeTrue();
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).DavkaID.Should().Be(FileName);
    }

    [Test]
    public async Task ExecuteAsync_ConfiguredSourceName_IsWrittenToTheBatchAndItsRows()
    {
        DropFile(FileName, ValidCsv);
        CsvImportOptions options = ImportOptions();
        options.Zdroj = "ARIA-CSV";

        await RunOneFolderCheckAsync(options);

        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).Zdroj.Should().Be("ARIA-CSV");
        (await db.ImportZaznamy.ToListAsync()).Should().OnlyContain(row => row.Zdroj == "ARIA-CSV");
    }

    [Test]
    public async Task ExecuteAsync_ImportDisabled_ReadsNothingAndLeavesTheFile()
    {
        DropFile(FileName, ValidCsv);
        CsvImportOptions options = ImportOptions();
        options.Povoleno = false;
        using CsvImportService service = Service(options, new Mock<IServiceScopeFactory>().Object);

        await service.StartAsync(CancellationToken.None);
        await service.ExecuteTask!.WaitAsync(s_hangGuard);

        File.Exists(Path.Combine(_inputFolder, FileName)).Should().BeTrue();
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.AnyAsync()).Should().BeFalse();
    }

    /// <summary>
    /// Starts the service, waits until it has released the service scope of the single file it found and stops it
    /// while it waits for the next check. Nothing sleeps: the end of the file is signalled by the scope itself.
    /// </summary>
    private async Task RunOneFolderCheckAsync(CsvImportOptions options)
    {
        var services = new ServiceCollection();
        services.AddApplication();
        services.AddScoped(_ => _database.CreateContext());
        services.AddScoped<IAppDbContext>(scoped => scoped.GetRequiredService<AppDbContext>());
        await using ServiceProvider provider = services.BuildServiceProvider();
        IServiceScopeFactory realScopeFactory = provider.GetRequiredService<IServiceScopeFactory>();

        var fileFinished = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var scopeFactory = new Mock<IServiceScopeFactory>();
        scopeFactory.Setup(factory => factory.CreateScope()).Returns(() =>
        {
            IServiceScope realScope = realScopeFactory.CreateScope();
            var scope = new Mock<IServiceScope>();
            scope.SetupGet(serviceScope => serviceScope.ServiceProvider).Returns(realScope.ServiceProvider);
            scope.Setup(serviceScope => serviceScope.Dispose()).Callback(() =>
            {
                realScope.Dispose();
                fileFinished.TrySetResult();
            });
            return scope.Object;
        });
        using CsvImportService service = Service(options, scopeFactory.Object);

        await service.StartAsync(CancellationToken.None);
        await fileFinished.Task.WaitAsync(s_hangGuard);
        await service.StopAsync(CancellationToken.None);
    }

    private CsvImportService Service(CsvImportOptions options, IServiceScopeFactory scopeFactory)
    {
        var environment = new Mock<IHostEnvironment>();
        environment.SetupGet(env => env.ContentRootPath).Returns(_root);

        return new CsvImportService(
            scopeFactory, NullLogger<CsvImportService>.Instance, Options.Create(options), environment.Object);
    }

    private void DropFile(string fileName, string content) =>
        File.WriteAllText(Path.Combine(_inputFolder, fileName), content, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));

    private static CsvImportOptions ImportOptions(string afterProcessing = "Archivovat") => new()
    {
        VstupniSlozka = InputFolderName,
        ArchivniSlozka = ArchiveFolderName,
        PoZpracovani = afterProcessing,
    };

    private static string HashOf(string content) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(content))).ToLowerInvariant();
}
