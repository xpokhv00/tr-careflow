using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class PrijmoutImportHandlerTests
{
    private const string OtherSource = "CSV";
    private const string OtherBatchName = "pacienti-2026-11-28.csv";
    private const string FileHash = "9f86d081884c7d659a2feae0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

    private static readonly ImportPacientItem s_validItem = new("900101/1234", "Novák", "Jan", "C2.1", "2026-11-30");
    private static readonly ImportPacientItem s_otherValidItem = new("8552035678", "Svobodová", "Marie", "C1.1", null);
    private static readonly ImportPacientItem s_invalidItem = new("90010112", "", "Jan", "C2.1", "30/11/2026");

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task Handle_ValidRecord_IsStoredAsRowWaitingForConfirmation()
    {
        DateTime before = DateTime.UtcNow;

        ImportPrijemDto receipt = await HandleAsync(Command(s_validItem));

        await using AppDbContext db = _database.CreateContext();
        ImportZaznam row = await db.ImportZaznamy.SingleAsync();
        row.Should().BeEquivalentTo(new
        {
            Zdroj = TestData.ImportSource,
            DavkaID = TestData.ImportBatchName,
            ImportDavkaID = (int?)receipt.ImportDavkaID,
            RodneCislo = "9001011234",
            LastName = "Novák",
            FirstName = "Jan",
            CourseId = "C2.1",
            CtSimDatum = new DateOnly(2026, 11, 30),
            Stav = ImportStav.Prijato,
            Vysledek = (string?)null,
            ZpracovanoDatumCas = (DateTime?)null,
            PacientID = (int?)null,
            SerieID = (int?)null,
        });
        row.PrijatoDatumCas.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
    }

    [Test]
    public async Task Handle_ValidRecord_CreatesNoPatientSeriesOrCourse()
    {
        await HandleAsync(Command(s_validItem));

        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        (await db.Kurzy.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task Handle_ValidRecord_IsReportedToTheSenderAsReceived()
    {
        ImportPrijemDto receipt = await HandleAsync(Command(s_validItem));

        await using AppDbContext db = _database.CreateContext();
        int rowId = (await db.ImportZaznamy.SingleAsync()).ImportZaznamID;
        receipt.Should().BeEquivalentTo(new
        {
            Zdroj = TestData.ImportSource,
            DavkaID = TestData.ImportBatchName,
            Prijato = 1,
            Aktualizovano = 0,
            Ignorovano = 0,
            Chybne = 0,
        });
        receipt.Polozky.Should().Equal(
            new ImportPrijemVysledekDto(rowId, "9001011234", "C2.1", ImportPrijemVysledek.Prijato, "Čeká na potvrzení obsluhou"));
    }

    [Test]
    public async Task Handle_ValidRecord_KeepsTheDataExactlyAsReceived()
    {
        await HandleAsync(Command(s_validItem));

        await using AppDbContext db = _database.CreateContext();
        ImportZaznam row = await db.ImportZaznamy.SingleAsync();
        JsonSerializer.Deserialize<ImportPacientItem>(row.Payload).Should().Be(s_validItem);
    }

    [Test]
    public async Task Handle_InvalidRecord_IsLoggedAsErrorRowWithEveryProblem()
    {
        const string Problems =
            "patientId musí mít 10 číslic (přijato: '90010112'); lastName je povinné; "
            + "ctSimDate má neplatný formát (přijato: '30/11/2026', očekáváno RRRR-MM-DD nebo DD.MM.RRRR)";

        ImportPrijemDto receipt = await HandleAsync(Command(s_invalidItem));

        await using AppDbContext db = _database.CreateContext();
        ImportZaznam row = await db.ImportZaznamy.SingleAsync();
        row.Should().BeEquivalentTo(new
        {
            ImportDavkaID = (int?)receipt.ImportDavkaID,
            RodneCislo = "90010112",
            LastName = "",
            FirstName = "Jan",
            CourseId = "C2.1",
            CtSimDatum = (DateOnly?)null,
            Stav = ImportStav.Chyba,
            Vysledek = Problems,
        });
        JsonSerializer.Deserialize<ImportPacientItem>(row.Payload).Should().Be(s_invalidItem);
    }

    [Test]
    public async Task Handle_InvalidRecord_IsReportedToTheSenderWithTheReason()
    {
        ImportPrijemDto receipt = await HandleAsync(Command(new ImportPacientItem("9001011234", "Novák", "Jan", "", null)));

        await using AppDbContext db = _database.CreateContext();
        int rowId = (await db.ImportZaznamy.SingleAsync()).ImportZaznamID;
        receipt.Chybne.Should().Be(1);
        receipt.Prijato.Should().Be(0);
        receipt.Polozky.Should().Equal(new ImportPrijemVysledekDto(rowId, "9001011234", "", ImportPrijemVysledek.Chyba, "courseId je povinné"));
    }

    [Test]
    public async Task Handle_InvalidRecordWithOverlongBirthNumber_KeepsOnlyWhatFitsTheColumn()
    {
        const string OverlongBirthNumber = "900101123490010112349001011234";

        await HandleAsync(Command(s_validItem with { PatientId = OverlongBirthNumber }));

        await using AppDbContext db = _database.CreateContext();
        ImportZaznam row = await db.ImportZaznamy.SingleAsync();
        row.Stav.Should().Be(ImportStav.Chyba);
        row.RodneCislo.Should().Be("90010112349001011234");
    }

    [Test]
    public async Task Handle_RecordThatIsAlreadyWaiting_RefreshesThatRowInsteadOfAddingAnother()
    {
        await HandleAsync(Command(s_validItem));
        var resent = new ImportPacientItem("9001011234", "Nováček", "Jan Pavel", "C2.1", "03.12.2026");

        ImportPrijemDto receipt = await HandleAsync(new PrijmoutImportCommand(OtherSource, OtherBatchName, [resent], ImportDavkaTyp.CSV, FileHash));

        await using AppDbContext db = _database.CreateContext();
        ImportZaznam row = await db.ImportZaznamy.SingleAsync();
        row.Should().BeEquivalentTo(new
        {
            Zdroj = OtherSource,
            DavkaID = OtherBatchName,
            ImportDavkaID = (int?)receipt.ImportDavkaID,
            RodneCislo = "9001011234",
            LastName = "Nováček",
            FirstName = "Jan Pavel",
            CourseId = "C2.1",
            CtSimDatum = new DateOnly(2026, 12, 3),
            Stav = ImportStav.Prijato,
        });
        JsonSerializer.Deserialize<ImportPacientItem>(row.Payload).Should().Be(resent);
    }

    [Test]
    public async Task Handle_RecordThatIsAlreadyWaiting_IsReportedToTheSenderAsUpdated()
    {
        ImportPrijemDto first = await HandleAsync(Command(s_validItem));

        ImportPrijemDto second = await HandleAsync(Command(s_validItem));

        second.Should().BeEquivalentTo(new { Prijato = 0, Aktualizovano = 1, Ignorovano = 0, Chybne = 0 });
        second.Polozky.Should().Equal(new ImportPrijemVysledekDto(
            first.Polozky[0].ImportZaznamID,
            "9001011234",
            "C2.1",
            ImportPrijemVysledek.Aktualizovano,
            "Záznam již čekal na zpracování — údaje byly aktualizovány"));
    }

    [Test]
    public async Task Handle_SameRecordTwiceInOneBatch_StoresItOnce()
    {
        ImportPrijemDto receipt = await HandleAsync(Command(s_validItem, s_validItem));

        receipt.Should().BeEquivalentTo(new { Prijato = 1, Aktualizovano = 1 });
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportZaznamy.CountAsync()).Should().Be(1);
    }

    [TestCase(ImportStav.Zpracovano, "Zpracovano")]
    [TestCase(ImportStav.Duplicita, "Duplicita")]
    public async Task Handle_RecordThatWasAlreadyProcessed_IsIgnored(ImportStav state, string stateName)
    {
        ImportZaznam processed = TestData.ImportRow(state, lastName: "Novák", result: "Založen nový pacient a série C2 (kurz C2.1).");
        await _database.SeedAsync(processed);
        var resent = new ImportPacientItem("900101/1234", "Nováček", "Jan", "C2.1", "2026-12-03");

        ImportPrijemDto receipt = await HandleAsync(Command(resent));

        receipt.Should().BeEquivalentTo(new { Prijato = 0, Aktualizovano = 0, Ignorovano = 1, Chybne = 0 });
        receipt.Polozky.Should().Equal(new ImportPrijemVysledekDto(
            processed.ImportZaznamID,
            "9001011234",
            "C2.1",
            ImportPrijemVysledek.Ignorovano,
            $"Záznam již byl zpracován ({stateName}) — nový záznam nebyl vytvořen"));
        await using AppDbContext db = _database.CreateContext();
        ImportZaznam row = await db.ImportZaznamy.SingleAsync();
        row.Should().BeEquivalentTo(new { Stav = state, LastName = "Novák", Vysledek = "Založen nový pacient a série C2 (kurz C2.1)." });
    }

    [Test]
    public async Task Handle_CorrectedRecordAfterAnInvalidOne_IsReceivedAsNewWaitingRow()
    {
        await _database.SeedAsync(TestData.ImportRow(ImportStav.Chyba, result: "ctSimDate má neplatný formát"));

        ImportPrijemDto receipt = await HandleAsync(Command(s_validItem));

        receipt.Prijato.Should().Be(1);
        await using AppDbContext db = _database.CreateContext();
        List<ImportStav> states = await db.ImportZaznamy.OrderBy(row => row.ImportZaznamID).Select(row => row.Stav).ToListAsync();
        states.Should().Equal(ImportStav.Chyba, ImportStav.Prijato);
    }

    [Test]
    public async Task Handle_AnotherCourseOfThePatientThatIsWaiting_IsStoredAsSeparateRow()
    {
        await HandleAsync(Command(s_validItem));

        ImportPrijemDto receipt = await HandleAsync(Command(s_validItem with { CourseId = "C3.1" }));

        receipt.Prijato.Should().Be(1);
        await using AppDbContext db = _database.CreateContext();
        List<string> courseIds = await db.ImportZaznamy.OrderBy(row => row.ImportZaznamID).Select(row => row.CourseId).ToListAsync();
        courseIds.Should().Equal("C2.1", "C3.1");
    }

    [Test]
    public async Task Handle_EveryRecordValid_LogsTheBatchAsReceived()
    {
        DateTime before = DateTime.UtcNow;

        ImportPrijemDto receipt = await HandleAsync(Command(s_validItem, s_otherValidItem));

        await using AppDbContext db = _database.CreateContext();
        ImportDavka batch = await db.ImportDavky.SingleAsync();
        batch.Should().BeEquivalentTo(new
        {
            receipt.ImportDavkaID,
            Zdroj = TestData.ImportSource,
            Typ = ImportDavkaTyp.API,
            DavkaID = TestData.ImportBatchName,
            HashSouboru = (string?)null,
            Stav = ImportDavkaStav.Prijato,
            PocetZaznamu = 2,
            PocetNovych = 2,
            PocetAktualizovanych = 0,
            PocetIgnorovanych = 0,
            PocetChyb = 0,
            Chyba = (string?)null,
        });
        batch.PrijatoDatumCas.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
    }

    [Test]
    public async Task Handle_SomeRecordsInvalid_LogsTheBatchAsPartlyFailed()
    {
        await HandleAsync(Command(s_validItem, s_invalidItem));

        await using AppDbContext db = _database.CreateContext();
        ImportDavka batch = await db.ImportDavky.SingleAsync();
        batch.Should().BeEquivalentTo(new
        {
            Stav = ImportDavkaStav.CastecneChyba,
            PocetZaznamu = 2,
            PocetNovych = 1,
            PocetChyb = 1,
            Chyba = "1 z 2 záznamů obsahuje chybu — viz záznamy ve stavu Chyba",
        });
    }

    [Test]
    public async Task Handle_EveryRecordInvalid_LogsTheBatchAsFailed()
    {
        await HandleAsync(Command(s_invalidItem, s_invalidItem with { PatientId = null }));

        await using AppDbContext db = _database.CreateContext();
        ImportDavka batch = await db.ImportDavky.SingleAsync();
        batch.Should().BeEquivalentTo(new
        {
            Stav = ImportDavkaStav.Chyba,
            PocetZaznamu = 2,
            PocetNovych = 0,
            PocetChyb = 2,
            Chyba = "2 z 2 záznamů obsahuje chybu — viz záznamy ve stavu Chyba",
        });
    }

    [Test]
    public async Task Handle_BatchWithEveryKindOfRecord_CountsEachOutcomeAndReportsThemInTheOrderSent()
    {
        ImportZaznam waiting = TestData.ImportRow(ImportStav.Prijato, birthNumber: "9001011234", courseId: "C2.1");
        ImportZaznam processed = TestData.ImportRow(ImportStav.Zpracovano, birthNumber: "7203154321", courseId: "C4.1");
        await _database.SeedAsync(waiting, processed);
        ImportPacientItem updated = s_validItem;
        var ignored = new ImportPacientItem("7203154321", "Dvořák", "Karel", "C4.1", null);

        ImportPrijemDto receipt = await HandleAsync(Command(s_otherValidItem, updated, ignored, s_invalidItem));

        receipt.Should().BeEquivalentTo(new { Prijato = 1, Aktualizovano = 1, Ignorovano = 1, Chybne = 1 });
        receipt.Polozky.Select(outcome => outcome.Vysledek).Should().Equal(
            ImportPrijemVysledek.Prijato,
            ImportPrijemVysledek.Aktualizovano,
            ImportPrijemVysledek.Ignorovano,
            ImportPrijemVysledek.Chyba);
        await using AppDbContext db = _database.CreateContext();
        ImportDavka batch = await db.ImportDavky.SingleAsync();
        batch.Should().BeEquivalentTo(new
        {
            Stav = ImportDavkaStav.CastecneChyba,
            PocetZaznamu = 4,
            PocetNovych = 1,
            PocetAktualizovanych = 1,
            PocetIgnorovanych = 1,
            PocetChyb = 1,
        });
    }

    [Test]
    public async Task Handle_CsvBatch_IsLoggedWithItsChannelAndFileHash()
    {
        await HandleAsync(new PrijmoutImportCommand(OtherSource, OtherBatchName, [s_validItem], ImportDavkaTyp.CSV, FileHash));

        await using AppDbContext db = _database.CreateContext();
        ImportDavka batch = await db.ImportDavky.SingleAsync();
        batch.Should().BeEquivalentTo(new { Zdroj = OtherSource, Typ = ImportDavkaTyp.CSV, DavkaID = OtherBatchName, HashSouboru = FileHash });
    }

    [Test]
    public void Constructor_NoDatabase_Throws()
    {
        Action create = () => _ = new PrijmoutImportHandler(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private async Task<ImportPrijemDto> HandleAsync(PrijmoutImportCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new PrijmoutImportHandler(db).Handle(command, CancellationToken.None);
    }

    private static PrijmoutImportCommand Command(params ImportPacientItem[] items) =>
        new(TestData.ImportSource, TestData.ImportBatchName, items);
}
