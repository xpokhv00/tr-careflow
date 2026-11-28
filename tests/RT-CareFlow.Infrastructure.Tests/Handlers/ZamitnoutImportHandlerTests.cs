using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class ZamitnoutImportHandlerTests
{
    private const int UnknownId = 9999;
    private const string RejectedByOperator = "Zamítnuto obsluhou";

    private TestDatabase _database = null!;
    private Mock<ICurrentUserService> _currentUser = null!;

    [SetUp]
    public void SetUp()
    {
        _database = new TestDatabase();
        _currentUser = new Mock<ICurrentUserService>();
        _currentUser.Setup(user => user.UserName).Returns(TestUsers.Operator);
    }

    [TestCase(ImportStav.Prijato)]
    [TestCase(ImportStav.Chyba)]
    public async Task Handle_WaitingOrFailedRow_IsRejected(ImportStav state)
    {
        ImportZaznam row = TestData.ImportRow(state);
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().Equal(new ImportZpracovaniVysledekDto(row.ImportZaznamID, ImportZpracovaniStav.Zamitnuto, RejectedByOperator, null, null));
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportZaznamy.SingleAsync()).Should().BeEquivalentTo(new { Stav = ImportStav.Zamitnuto, Vysledek = RejectedByOperator });
    }

    [Test]
    public async Task Handle_RejectedRow_RecordsWhoRejectedItAndWhen()
    {
        ImportZaznam row = TestData.ImportRow();
        await _database.SeedAsync(row);
        DateTime before = DateTime.UtcNow;

        await HandleAsync(row.ImportZaznamID);

        await using AppDbContext db = _database.CreateContext();
        ImportZaznam stored = await db.ImportZaznamy.SingleAsync();
        stored.ZpracovalKym.Should().Be(TestUsers.Operator);
        stored.ZpracovanoDatumCas.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
    }

    [Test]
    public async Task Handle_RejectedRow_CreatesNoPatientOrSeries()
    {
        ImportZaznam row = TestData.ImportRow();
        await _database.SeedAsync(row);

        await HandleAsync(row.ImportZaznamID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.Serie.AnyAsync()).Should().BeFalse();
    }

    [TestCase(ImportStav.Zpracovano, ImportZpracovaniStav.Zpracovano)]
    [TestCase(ImportStav.Duplicita, ImportZpracovaniStav.Duplicita)]
    [TestCase(ImportStav.Zamitnuto, ImportZpracovaniStav.Zamitnuto)]
    public async Task Handle_RowThatIsAlreadyFinished_IsLeftAsItIsAndReportedWithItsState(ImportStav state, ImportZpracovaniStav reported)
    {
        const string EarlierResult = "Výsledek dřívějšího zpracování";
        ImportZaznam row = TestData.ImportRow(state, result: EarlierResult);
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().Equal(new ImportZpracovaniVysledekDto(row.ImportZaznamID, reported, EarlierResult, null, null));
        await using AppDbContext db = _database.CreateContext();
        (await db.ImportZaznamy.SingleAsync()).Should().BeEquivalentTo(new
        {
            Stav = state,
            Vysledek = EarlierResult,
            ZpracovalKym = (string?)null,
            ZpracovanoDatumCas = (DateTime?)null,
        });
    }

    [Test]
    public async Task Handle_UnknownId_ReportsThatTheRowDoesNotExist()
    {
        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(UnknownId);

        results.Should().Equal(new ImportZpracovaniVysledekDto(UnknownId, ImportZpracovaniStav.NotFound, "Záznam neexistuje", null, null));
    }

    [Test]
    public async Task Handle_SeveralRowsWithOneUnknown_ReportsEveryRequestedRowInOrder()
    {
        ImportZaznam waiting = TestData.ImportRow();
        ImportZaznam processed = TestData.ImportRow(ImportStav.Zpracovano, birthNumber: TestData.OtherBirthNumber);
        await _database.SeedAsync(waiting, processed);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(processed.ImportZaznamID, UnknownId, waiting.ImportZaznamID);

        results.Select(result => (result.ImportZaznamID, result.Stav)).Should().Equal(
            (processed.ImportZaznamID, ImportZpracovaniStav.Zpracovano),
            (UnknownId, ImportZpracovaniStav.NotFound),
            (waiting.ImportZaznamID, ImportZpracovaniStav.Zamitnuto));
    }

    [Test]
    public async Task Handle_SameIdRequestedTwice_ReportsTheRowOnce()
    {
        ImportZaznam row = TestData.ImportRow();
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID, row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Zamitnuto);
    }

    [Test]
    public async Task Handle_RowsNotRequested_StayWaiting()
    {
        ImportZaznam rejected = TestData.ImportRow();
        ImportZaznam untouched = TestData.ImportRow(birthNumber: TestData.OtherBirthNumber);
        await _database.SeedAsync(rejected, untouched);

        await HandleAsync(rejected.ImportZaznamID);

        await using AppDbContext db = _database.CreateContext();
        (await db.ImportZaznamy.SingleAsync(row => row.ImportZaznamID == untouched.ImportZaznamID)).Stav.Should().Be(ImportStav.Prijato);
    }

    private async Task<IReadOnlyList<ImportZpracovaniVysledekDto>> HandleAsync(params int[] ids)
    {
        await using AppDbContext db = _database.CreateContext();
        var handler = new ZamitnoutImportHandler(db, _currentUser.Object);

        return await handler.Handle(new ZamitnoutImportCommand(ids), CancellationToken.None);
    }
}
