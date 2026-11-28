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
public class ZpracovatImportHandlerTests
{
    private const int UnknownId = 9999;

    private static readonly DateOnly s_ctSimDate = new(2026, 11, 30);

    private TestDatabase _database = null!;
    private Mock<ICurrentUserService> _currentUser = null!;

    [SetUp]
    public void SetUp()
    {
        _database = new TestDatabase();
        _currentUser = new Mock<ICurrentUserService>();
        _currentUser.Setup(user => user.UserName).Returns(TestUsers.Operator);
    }

    [Test]
    public async Task Handle_RowOfUnknownPatient_CreatesThePatientTheSeriesAndTheCourse()
    {
        ImportZaznam row = TestData.ImportRow(courseId: "C2.1", ctSimDate: s_ctSimDate);
        await _database.SeedAsync(row);

        await HandleAsync(row.ImportZaznamID);

        await using AppDbContext db = _database.CreateContext();
        Kurz course = await db.Kurzy.Include(kurz => kurz.Serie).ThenInclude(serie => serie.Pacient).SingleAsync();
        course.Name.Should().Be("C2.1");
        course.Serie.Should().BeEquivalentTo(new { Name = "C2", CtSimDatum = s_ctSimDate, Archivovano = false, Odstraneno = false });
        course.Serie.Pacient.Should().BeEquivalentTo(new { RodneCislo = TestData.BirthNumber, LastName = "Novák", FirstName = "Jan" });
    }

    [Test]
    public async Task Handle_RowOfUnknownPatient_MarksTheRowProcessedAndLinksWhatWasCreated()
    {
        ImportZaznam row = TestData.ImportRow(courseId: "C2.1");
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie.SingleAsync();
        ImportZaznam stored = await db.ImportZaznamy.SingleAsync();
        stored.Should().BeEquivalentTo(new
        {
            Stav = ImportStav.Zpracovano,
            Vysledek = "Založen nový pacient a série C2 (kurz C2.1).",
            PacientID = (int?)series.PacientID,
            SerieID = (int?)series.SerieID,
        });
        results.Should().Equal(new ImportZpracovaniVysledekDto(
            row.ImportZaznamID, ImportZpracovaniStav.Zpracovano, "Založen nový pacient a série C2 (kurz C2.1).", series.PacientID, series.SerieID));
    }

    [Test]
    public async Task Handle_RowOfKnownPatientWithoutThatSeries_CreatesOnlyTheSeries()
    {
        Pacient patient = TestData.Patient();
        ImportZaznam row = TestData.ImportRow(courseId: "C2.1");
        await _database.SeedAsync(TestData.Series(patient, "C1"), row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Vysledek.Should().Be("Pacient již existoval, založena nová série C2 (kurz C2.1).");
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(1);
        List<Serie> series = await db.Serie.OrderBy(serie => serie.Name).ToListAsync();
        series.Select(serie => (serie.Name, serie.PacientID)).Should().Equal(("C1", patient.PacientID), ("C2", patient.PacientID));
        (await db.Kurzy.SingleAsync()).Should().BeEquivalentTo(new { Name = "C2.1", series[1].SerieID });
    }

    [Test]
    public async Task Handle_RowOfSeriesAndCourseThatAlreadyExist_CreatesNothingAndMarksTheRowAsDuplicate()
    {
        Pacient patient = TestData.Patient();
        Serie existing = TestData.Series(patient, "C2");
        ImportZaznam row = TestData.ImportRow(courseId: "C2.1");
        await _database.SeedAsync(existing, TestData.Course(existing, "C2.1"), row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().Equal(new ImportZpracovaniVysledekDto(
            row.ImportZaznamID,
            ImportZpracovaniStav.Duplicita,
            "Série C2 u pacienta Novák Jan již existuje — nic nebylo založeno",
            patient.PacientID,
            existing.SerieID));
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(1);
        (await db.Serie.CountAsync()).Should().Be(1);
        (await db.Kurzy.CountAsync()).Should().Be(1);
        (await db.ImportZaznamy.SingleAsync()).Stav.Should().Be(ImportStav.Duplicita);
    }

    [Test]
    public async Task Handle_RowNamingOnlyTheSeriesThatAlreadyExists_CreatesNothingAndMarksTheRowAsDuplicate()
    {
        Pacient patient = TestData.Patient();
        Serie existing = TestData.Series(patient, "C2");
        ImportZaznam row = TestData.ImportRow(courseId: "C2");
        await _database.SeedAsync(existing, row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Duplicita);
        await using AppDbContext db = _database.CreateContext();
        (await db.Kurzy.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task Handle_RowOfFurtherCourseOfSeriesThatAlreadyExists_AddsTheCourseToThatSeries()
    {
        Pacient patient = TestData.Patient();
        Serie existing = TestData.Series(patient, "C2");
        ImportZaznam row = TestData.ImportRow(courseId: "C2.2");
        await _database.SeedAsync(existing, TestData.Course(existing, "C2.1"), row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().Equal(new ImportZpracovaniVysledekDto(
            row.ImportZaznamID,
            ImportZpracovaniStav.Zpracovano,
            "Série C2 již existovala, založen nový kurz C2.2.",
            patient.PacientID,
            existing.SerieID));
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.CountAsync()).Should().Be(1);
        (await db.Kurzy.Where(course => course.SerieID == existing.SerieID).Select(course => course.Name).ToListAsync())
            .Should().BeEquivalentTo(["C2.1", "C2.2"]);
    }

    [Test]
    public async Task Handle_TwoCoursesOfOneNewSeriesConfirmedTogether_CreatesOneSeriesWithBothCourses()
    {
        ImportZaznam first = TestData.ImportRow(courseId: "C2.1");
        ImportZaznam second = TestData.ImportRow(courseId: "C2.2");
        await _database.SeedAsync(first, second);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(first.ImportZaznamID, second.ImportZaznamID);

        results.Select(result => result.Stav).Should().Equal(ImportZpracovaniStav.Zpracovano, ImportZpracovaniStav.Zpracovano);
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Name.Should().Be("C2");
        (await db.Kurzy.Select(course => course.Name).ToListAsync()).Should().BeEquivalentTo(["C2.1", "C2.2"]);
    }

    [Test]
    public async Task Handle_RowThatArrivedWithUnreadableDate_StaysAnErrorWhenRetried()
    {
        ImportZaznam row = TestData.ImportRow(ImportStav.Chyba, courseId: "C2.1");
        row.Payload = """{"PatientId":"9001011234","LastName":"Novák","FirstName":"Jan","CourseId":"C2.1","CtSimDate":"30/11/2026"}""";
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Chyba);
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        (await db.ImportZaznamy.SingleAsync()).Vysledek.Should().Contain("ctSimDate má neplatný formát");
    }

    [Test]
    public async Task Handle_RowThatArrivedWithTooLongSurname_StaysAnErrorWhenRetried()
    {
        string longSurname = new('n', 150);
        ImportZaznam row = TestData.ImportRow(ImportStav.Chyba, lastName: longSurname[..100], courseId: "C2.1");
        row.Payload = $$"""{"PatientId":"9001011234","LastName":"{{longSurname}}","FirstName":"Jan","CourseId":"C2.1","CtSimDate":null}""";
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Chyba);
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task Handle_RowWithUnreadablePayload_IsValidatedFromItsStoredValues()
    {
        ImportZaznam row = TestData.ImportRow(courseId: "C2.1");
        row.Payload = "not json";
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Zpracovano);
    }

    [Test]
    public async Task Handle_RowOfSeriesThatWasDeleted_CreatesTheSeriesAgain()
    {
        Pacient patient = TestData.Patient();
        ImportZaznam row = TestData.ImportRow(courseId: "C2.1");
        await _database.SeedAsync(TestData.Series(patient, "C2", isDeleted: true), row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Zpracovano);
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.CountAsync(serie => serie.Name == "C2" && !serie.Odstraneno)).Should().Be(1);
    }

    [Test]
    public async Task Handle_SeriesOfTheSameNameBelongsToAnotherPatient_IsNotTreatedAsDuplicate()
    {
        Pacient otherPatient = TestData.Patient(TestData.OtherBirthNumber, "Svobodová", "Marie");
        ImportZaznam row = TestData.ImportRow(courseId: "C2.1");
        await _database.SeedAsync(TestData.Series(otherPatient, "C2"), row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Vysledek.Should().Be("Založen nový pacient a série C2 (kurz C2.1).");
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(2);
        (await db.Serie.CountAsync()).Should().Be(2);
    }

    [Test]
    public async Task Handle_NameDiffersFromThePatientInTheApplication_WarnsTheOperatorAndKeepsTheStoredName()
    {
        ImportZaznam row = TestData.ImportRow(lastName: "Nováková", firstName: "Jana", courseId: "C2.1");
        await _database.SeedAsync(TestData.Patient(lastName: "Novák", firstName: "Jan"), row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Vysledek.Should().Be(
            "Pacient již existoval, založena nová série C2 (kurz C2.1). Pozor: jméno v aplikaci je Novák Jan, v importu Nováková Jana.");
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.SingleAsync()).FullName.Should().Be("Novák Jan");
    }

    [Test]
    public async Task Handle_NameDiffersOnlyInLetterCase_DoesNotWarn()
    {
        ImportZaznam row = TestData.ImportRow(lastName: "NOVÁK", firstName: "JAN", courseId: "C2.1");
        await _database.SeedAsync(TestData.Patient(lastName: "Novák", firstName: "Jan"), row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Vysledek.Should().Be("Pacient již existoval, založena nová série C2 (kurz C2.1).");
    }

    [Test]
    public async Task Handle_CourseIdWithoutSeriesPart_NamesTheSeriesAfterTheWholeIdentifier()
    {
        ImportZaznam row = TestData.ImportRow(courseId: "C5");
        await _database.SeedAsync(row);

        await HandleAsync(row.ImportZaznamID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Name.Should().Be("C5");
        (await db.Kurzy.SingleAsync()).Name.Should().Be("C5");
    }

    [Test]
    public async Task Handle_ProcessedRow_RecordsWhoConfirmedItAndWhen()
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

    [TestCase(ImportStav.Zpracovano, ImportZpracovaniStav.Zpracovano, "Zpracovano")]
    [TestCase(ImportStav.Duplicita, ImportZpracovaniStav.Duplicita, "Duplicita")]
    [TestCase(ImportStav.Zamitnuto, ImportZpracovaniStav.Zamitnuto, "Zamitnuto")]
    public async Task Handle_RowThatIsAlreadyFinished_IsNotProcessedAgain(ImportStav state, ImportZpracovaniStav reported, string stateName)
    {
        ImportZaznam row = TestData.ImportRow(state, result: "Zamítnuto obsluhou");
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().Equal(new ImportZpracovaniVysledekDto(
            row.ImportZaznamID, reported, $"Záznam je již ve stavu {stateName} — nezpracováno znovu", null, null));
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        (await db.ImportZaznamy.SingleAsync()).Should().BeEquivalentTo(new
        {
            Stav = state,
            Vysledek = "Zamítnuto obsluhou",
            ZpracovalKym = (string?)null,
        });
    }

    [Test]
    public async Task Handle_UnknownId_ReportsThatTheRowDoesNotExist()
    {
        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(UnknownId);

        results.Should().Equal(new ImportZpracovaniVysledekDto(UnknownId, ImportZpracovaniStav.NotFound, "Záznam neexistuje", null, null));
    }

    [Test]
    public async Task Handle_RowThatFailedBeforeAndIsValid_IsProcessedOnRetry()
    {
        ImportZaznam row = TestData.ImportRow(ImportStav.Chyba, result: "Chyba při zpracování: spojení s databází bylo přerušeno");
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Zpracovano);
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(1);
        (await db.Serie.CountAsync()).Should().Be(1);
    }

    [Test]
    public async Task Handle_ErrorRowThatIsStillInvalid_StaysInErrorAndCreatesNothing()
    {
        ImportZaznam row = TestData.ImportRow(ImportStav.Chyba, birthNumber: "90010112", result: "patientId musí mít 10 číslic (přijato: '90010112')");
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID);

        results.Should().Equal(new ImportZpracovaniVysledekDto(
            row.ImportZaznamID, ImportZpracovaniStav.Chyba, "patientId musí mít 10 číslic (přijato: '90010112')", null, null));
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        (await db.ImportZaznamy.SingleAsync()).Stav.Should().Be(ImportStav.Chyba);
    }

    [Test]
    public async Task Handle_SameIdRequestedTwice_ProcessesTheRowOnce()
    {
        ImportZaznam row = TestData.ImportRow();
        await _database.SeedAsync(row);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(row.ImportZaznamID, row.ImportZaznamID);

        results.Should().ContainSingle().Which.Stav.Should().Be(ImportZpracovaniStav.Zpracovano);
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.CountAsync()).Should().Be(1);
    }

    [Test]
    public async Task Handle_TwoSeriesOfOneUnknownPatient_CreatesThePatientOnce()
    {
        ImportZaznam first = TestData.ImportRow(courseId: "C1.1");
        ImportZaznam second = TestData.ImportRow(courseId: "C2.1");
        await _database.SeedAsync(first, second);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(first.ImportZaznamID, second.ImportZaznamID);

        results.Select(result => result.Vysledek).Should().Equal(
            "Založen nový pacient a série C1 (kurz C1.1).",
            "Pacient již existoval, založena nová série C2 (kurz C2.1).");
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(1);
        (await db.Serie.Select(serie => serie.Name).ToListAsync()).Should().BeEquivalentTo("C1", "C2");
    }

    [Test]
    public async Task Handle_SeveralRowsWithOneUnknown_ReportsEveryRequestedRowInOrder()
    {
        ImportZaznam waiting = TestData.ImportRow();
        ImportZaznam rejected = TestData.ImportRow(ImportStav.Zamitnuto, birthNumber: TestData.OtherBirthNumber);
        await _database.SeedAsync(waiting, rejected);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await HandleAsync(rejected.ImportZaznamID, UnknownId, waiting.ImportZaznamID);

        results.Select(result => (result.ImportZaznamID, result.Stav)).Should().Equal(
            (rejected.ImportZaznamID, ImportZpracovaniStav.Zamitnuto),
            (UnknownId, ImportZpracovaniStav.NotFound),
            (waiting.ImportZaznamID, ImportZpracovaniStav.Zpracovano));
    }

    [Test]
    public async Task Handle_SavingFails_CreatesNothingAndLeavesTheRowInErrorForRetry()
    {
        ImportZaznam row = TestData.ImportRow();
        await _database.SeedAsync(row);
        await using AppDbContext realDb = _database.CreateContext();
        var failingDb = new Mock<IAppDbContext>();
        failingDb.SetupGet(db => db.ImportZaznamy).Returns(realDb.ImportZaznamy);
        failingDb.SetupGet(db => db.Pacienti).Returns(realDb.Pacienti);
        failingDb.SetupGet(db => db.Serie).Returns(realDb.Serie);
        failingDb.SetupGet(db => db.Kurzy).Returns(realDb.Kurzy);
        failingDb
            .SetupSequence(db => db.SaveChangesAsync(It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("Spojení s databází bylo přerušeno"))
            .Returns(() => realDb.SaveChangesAsync());
        var handler = new ZpracovatImportHandler(failingDb.Object, _currentUser.Object);

        IReadOnlyList<ImportZpracovaniVysledekDto> results = await handler.Handle(
            new ZpracovatImportCommand([row.ImportZaznamID]), CancellationToken.None);

        results.Should().Equal(new ImportZpracovaniVysledekDto(
            row.ImportZaznamID, ImportZpracovaniStav.Chyba, "Chyba při zpracování: Spojení s databází bylo přerušeno", null, null));
        failingDb.Verify(db => db.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Exactly(2));
        await using AppDbContext verification = _database.CreateContext();
        (await verification.Pacienti.AnyAsync()).Should().BeFalse();
        (await verification.Serie.AnyAsync()).Should().BeFalse();
        (await verification.Kurzy.AnyAsync()).Should().BeFalse();
        (await verification.ImportZaznamy.SingleAsync()).Stav.Should().Be(ImportStav.Chyba);
    }

    [Test]
    public void Constructor_NoCurrentUser_Throws()
    {
        using AppDbContext db = _database.CreateContext();

        Action create = () => _ = new ZpracovatImportHandler(db, null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private async Task<IReadOnlyList<ImportZpracovaniVysledekDto>> HandleAsync(params int[] ids)
    {
        await using AppDbContext db = _database.CreateContext();
        var handler = new ZpracovatImportHandler(db, _currentUser.Object);

        return await handler.Handle(new ZpracovatImportCommand(ids), CancellationToken.None);
    }
}
