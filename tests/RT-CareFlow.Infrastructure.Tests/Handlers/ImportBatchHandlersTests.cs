using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class ImportBatchHandlersTests
{
    private const int UnknownId = 9999;
    private const string FileName = "pacienti-2026-11-28.csv";
    private const string FileHash = "9f86d081884c7d659a2feae0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";
    private const string RereadScheduled = "Naplánováno opakované načtení — soubor bude načten při další kontrole složky";

    private static readonly DateTime s_monday = new(2026, 11, 23, 8, 0, 0, DateTimeKind.Utc);

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task LogFailedBatch_FileThatCouldNotBeRead_IsLoggedAsFailedBatchWithTheReason()
    {
        DateTime before = DateTime.UtcNow;
        await using AppDbContext handlerDb = _database.CreateContext();
        var command = new ZalogovatChybnouDavkuCommand("CSV", ImportDavkaTyp.CSV, FileName, FileHash, "Soubor není v kódování UTF-8");

        int batchId = await new ZalogovatChybnouDavkuHandler(handlerDb).Handle(command, CancellationToken.None);

        await using AppDbContext db = _database.CreateContext();
        ImportDavka batch = await db.ImportDavky.SingleAsync();
        batch.Should().BeEquivalentTo(new
        {
            ImportDavkaID = batchId,
            Zdroj = "CSV",
            Typ = ImportDavkaTyp.CSV,
            DavkaID = FileName,
            HashSouboru = FileHash,
            Stav = ImportDavkaStav.Chyba,
            Chyba = "Soubor není v kódování UTF-8",
            PocetZaznamu = 0,
        });
        batch.PrijatoDatumCas.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
        (await db.ImportZaznamy.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task Reread_CsvBatchWithFileHash_ForgetsTheHashSoThatTheFileIsReadAgain()
    {
        ImportDavka batch = TestData.ImportBatch(ImportDavkaTyp.CSV, ImportDavkaStav.Chyba, FileHash, error: "V hlavičce chybí sloupce: CtSimDate");
        await _database.SeedAsync(batch);

        ImportDavkaDto result = await RereadAsync(batch.ImportDavkaID);

        result.SouborAkce.Should().Be(RereadScheduled);
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).Should().BeEquivalentTo(new
        {
            HashSouboru = (string?)null,
            SouborAkce = RereadScheduled,
            Stav = ImportDavkaStav.Chyba,
            Chyba = "V hlavičce chybí sloupce: CtSimDate",
        });
    }

    [Test]
    public async Task Reread_BatchReceivedThroughTheApi_IsReturnedUnchanged()
    {
        ImportDavka batch = TestData.ImportBatch(ImportDavkaTyp.API);
        await _database.SeedAsync(batch);

        ImportDavkaDto result = await RereadAsync(batch.ImportDavkaID);

        result.Should().BeEquivalentTo(new { batch.ImportDavkaID, Typ = ImportDavkaTyp.API, SouborAkce = (string?)null });
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportDavky.SingleAsync()).SouborAkce.Should().BeNull();
    }

    [Test]
    public async Task Reread_CsvBatchWhoseRereadIsAlreadyScheduled_IsReturnedUnchanged()
    {
        ImportDavka batch = TestData.ImportBatch(ImportDavkaTyp.CSV, ImportDavkaStav.Chyba, fileHash: null, fileAction: RereadScheduled);
        await _database.SeedAsync(batch);

        ImportDavkaDto result = await RereadAsync(batch.ImportDavkaID);

        result.SouborAkce.Should().Be(RereadScheduled);
    }

    [Test]
    public async Task Reread_UnknownBatch_ThrowsNotFound()
    {
        Func<Task> reread = () => RereadAsync(UnknownId);

        await reread.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Dávka 9999 neexistuje");
    }

    [Test]
    public async Task Reread_BatchWithRows_ReportsHowManyOfThemStillWait()
    {
        ImportDavka batch = TestData.ImportBatch(ImportDavkaTyp.CSV, ImportDavkaStav.CastecneChyba, FileHash);
        ImportDavka otherBatch = TestData.ImportBatch(ImportDavkaTyp.API);
        await _database.SeedAsync(batch, otherBatch);
        await _database.SeedAsync(
            TestData.ImportRow(ImportStav.Prijato, courseId: "C1.1", batchId: batch.ImportDavkaID),
            TestData.ImportRow(ImportStav.Prijato, courseId: "C2.1", batchId: batch.ImportDavkaID),
            TestData.ImportRow(ImportStav.Chyba, courseId: "C3.1", batchId: batch.ImportDavkaID),
            TestData.ImportRow(ImportStav.Prijato, courseId: "C4.1", batchId: otherBatch.ImportDavkaID));

        ImportDavkaDto result = await RereadAsync(batch.ImportDavkaID);

        result.PocetCekajicich.Should().Be(2);
    }

    [Test]
    public async Task GetBatches_SeveralBatches_ReturnsThemNewestFirst()
    {
        await _database.SeedAsync(
            TestData.ImportBatch(receivedAt: s_monday, batchName: "monday"),
            TestData.ImportBatch(receivedAt: s_monday.AddDays(2), batchName: "wednesday"),
            TestData.ImportBatch(receivedAt: s_monday.AddDays(1), batchName: "tuesday"));

        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery());

        result.Items.Select(batch => batch.DavkaID).Should().Equal("wednesday", "tuesday", "monday");
        result.TotalCount.Should().Be(3);
    }

    [Test]
    public async Task GetBatches_BatchesReceivedAtTheSameTime_ReturnsTheLaterLoggedFirst()
    {
        ImportDavka first = TestData.ImportBatch(receivedAt: s_monday, batchName: "first");
        ImportDavka second = TestData.ImportBatch(receivedAt: s_monday, batchName: "second");
        await _database.SeedAsync(first);
        await _database.SeedAsync(second);

        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery());

        result.Items.Select(batch => batch.DavkaID).Should().Equal("second", "first");
    }

    [Test]
    public async Task GetBatches_LoggedBatch_ReturnsItsCountersAndOutcome()
    {
        ImportDavka batch = TestData.ImportBatch(ImportDavkaTyp.CSV, ImportDavkaStav.CastecneChyba, FileHash, s_monday, FileName, "1 z 3 záznamů obsahuje chybu", "Ponechán ve vstupní složce kvůli chybám");
        batch.PocetZaznamu = 3;
        batch.PocetNovych = 1;
        batch.PocetAktualizovanych = 1;
        batch.PocetChyb = 1;
        await _database.SeedAsync(batch);

        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery());

        result.Items.Should().Equal(new ImportDavkaDto(
            batch.ImportDavkaID,
            TestData.ImportSource,
            ImportDavkaTyp.CSV,
            FileName,
            s_monday,
            ImportDavkaStav.CastecneChyba,
            PocetZaznamu: 3,
            PocetNovych: 1,
            PocetAktualizovanych: 1,
            PocetIgnorovanych: 0,
            PocetChyb: 1,
            "1 z 3 záznamů obsahuje chybu",
            "Ponechán ve vstupní složce kvůli chybám",
            PocetCekajicich: 0));
    }

    [Test]
    public async Task GetBatches_BatchesWithRowsInSeveralStates_CountsOnlyTheWaitingRowsOfEachBatch()
    {
        ImportDavka busy = TestData.ImportBatch(receivedAt: s_monday.AddDays(1), batchName: "busy");
        ImportDavka finished = TestData.ImportBatch(receivedAt: s_monday, batchName: "finished");
        await _database.SeedAsync(busy, finished);
        await _database.SeedAsync(
            TestData.ImportRow(ImportStav.Prijato, courseId: "C1.1", batchId: busy.ImportDavkaID),
            TestData.ImportRow(ImportStav.Prijato, courseId: "C2.1", batchId: busy.ImportDavkaID),
            TestData.ImportRow(ImportStav.Zamitnuto, courseId: "C3.1", batchId: busy.ImportDavkaID),
            TestData.ImportRow(ImportStav.Zpracovano, courseId: "C4.1", batchId: finished.ImportDavkaID),
            TestData.ImportRow(ImportStav.Prijato, courseId: "C5.1", batchId: null));

        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery());

        result.Items.Select(batch => (batch.DavkaID, batch.PocetCekajicich)).Should().Equal(("busy", 2), ("finished", 0));
    }

    [Test]
    public async Task GetBatches_SecondPage_ReturnsTheRemainingBatchesAndTheTotalCount()
    {
        await SeedBatchesAsync(5);

        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery(Page: 2, PageSize: 2));

        result.Items.Select(batch => batch.DavkaID).Should().Equal("batch-3", "batch-2");
        result.Should().BeEquivalentTo(new { TotalCount = 5, Page = 2, PageSize = 2 });
    }

    [TestCase(0)]
    [TestCase(-3)]
    public async Task GetBatches_PageBelowOne_ReturnsTheFirstPage(int page)
    {
        await SeedBatchesAsync(3);

        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery(Page: page, PageSize: 2));

        result.Page.Should().Be(1);
        result.Items.Select(batch => batch.DavkaID).Should().Equal("batch-5", "batch-4");
    }

    [TestCase(0, 1)]
    [TestCase(-10, 1)]
    [TestCase(500, 500)]
    [TestCase(501, 500)]
    public async Task GetBatches_PageSizeOutOfRange_IsLimitedToOneToFiveHundred(int requested, int expected)
    {
        await SeedBatchesAsync(2);

        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery(PageSize: requested));

        result.PageSize.Should().Be(expected);
        result.Items.Should().HaveCount(Math.Min(expected, 2));
    }

    [Test]
    public async Task GetBatches_NothingReceivedYet_ReturnsEmptyPage()
    {
        PagedResult<ImportDavkaDto> result = await GetBatchesAsync(new GetImportDavkyQuery());

        result.Items.Should().BeEmpty();
        result.TotalCount.Should().Be(0);
    }

    /// <summary>Seeds batches named batch-5, batch-4 … counting down, the highest number being the newest.</summary>
    private async Task SeedBatchesAsync(int count)
    {
        const int NewestNumber = 5;
        object[] batches = Enumerable.Range(0, count)
            .Select(index => (object)TestData.ImportBatch(receivedAt: s_monday.AddHours(-index), batchName: $"batch-{NewestNumber - index}"))
            .ToArray();
        await _database.SeedAsync(batches);
    }

    private async Task<ImportDavkaDto> RereadAsync(int batchId)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new ZnovuNacistDavkuHandler(db).Handle(new ZnovuNacistDavkuCommand(batchId), CancellationToken.None);
    }

    private async Task<PagedResult<ImportDavkaDto>> GetBatchesAsync(GetImportDavkyQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetImportDavkyHandler(db).Handle(query, CancellationToken.None);
    }
}
