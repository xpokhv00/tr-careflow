using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class PacientHandlersTests
{
    private const int UnknownId = 9999;

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task GetList_SeveralPatients_ReturnsThemOrderedBySurnameThenFirstName()
    {
        await _database.SeedAsync(
            TestData.Patient("9001011234", "Novák", "Petr"),
            TestData.Patient("7203154321", "Svoboda", "Karel"),
            TestData.Patient("8001011111", "Novák", "Jan"),
            TestData.Patient("6512121111", "Dvořák", "Petr"));

        PagedResult<PacientDto> result = await GetListAsync(new GetPacientListQuery());

        result.Items.Select(patient => patient.FullName).Should().Equal("Dvořák Petr", "Novák Jan", "Novák Petr", "Svoboda Karel");
        result.TotalCount.Should().Be(4);
    }

    [TestCase("nov", "Novák Jan")]
    [TestCase("NOVÁK", "Novák Jan")]
    [TestCase("marie", "Svobodová Marie")]
    [TestCase("8552", "Svobodová Marie")]
    public async Task GetList_SearchText_MatchesSurnameFirstNameOrBirthNumberWithoutCase(string search, string expected)
    {
        await SeedNovakAndSvobodovaAsync();

        PagedResult<PacientDto> result = await GetListAsync(new GetPacientListQuery(Search: search));

        result.Items.Select(patient => patient.FullName).Should().Equal(expected);
        result.TotalCount.Should().Be(1);
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public async Task GetList_BlankSearchText_ReturnsEveryPatient(string? search)
    {
        await SeedNovakAndSvobodovaAsync();

        PagedResult<PacientDto> result = await GetListAsync(new GetPacientListQuery(Search: search));

        result.TotalCount.Should().Be(2);
    }

    [Test]
    public async Task GetList_SearchTextThatMatchesNobody_ReturnsEmptyPage()
    {
        await SeedNovakAndSvobodovaAsync();

        PagedResult<PacientDto> result = await GetListAsync(new GetPacientListQuery(Search: "Procházka"));

        result.Items.Should().BeEmpty();
        result.TotalCount.Should().Be(0);
    }

    [Test]
    public async Task GetList_PatientIdentifier_ReturnsThatPatientWhateverTheSearchText()
    {
        Pacient novak = TestData.Patient(TestData.BirthNumber, "Novák", "Jan");
        await _database.SeedAsync(novak, TestData.Patient(TestData.OtherBirthNumber, "Svobodová", "Marie"));

        PagedResult<PacientDto> result = await GetListAsync(new GetPacientListQuery(Search: "Svobodová", PacientId: novak.PacientID));

        result.Items.Select(patient => patient.FullName).Should().Equal("Novák Jan");
    }

    [Test]
    public async Task GetList_SecondPage_ReturnsTheNextPatientsAndTheCountOfAllMatches()
    {
        await _database.SeedAsync(
            TestData.Patient("6001010001", "Adámek", "Jiří"),
            TestData.Patient("6001010002", "Beneš", "Jiří"),
            TestData.Patient("6001010003", "Fiala", "Jiří"),
            TestData.Patient("6001010004", "Horák", "Jiří"),
            TestData.Patient("6001010005", "Jelínek", "Jiří"));

        PagedResult<PacientDto> result = await GetListAsync(new GetPacientListQuery(Page: 2, PageSize: 2));

        result.Items.Select(patient => patient.LastName).Should().Equal("Fiala", "Horák");
        result.Should().BeEquivalentTo(new { TotalCount = 5, Page = 2, PageSize = 2 });
    }

    [Test]
    public async Task GetDetail_ExistingPatient_ReturnsTheBirthNumberAndName()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(patient);

        PacientDetailDto? detail = await GetDetailAsync(patient.PacientID);

        detail.Should().BeEquivalentTo(new
        {
            patient.PacientID,
            RodneCislo = TestData.BirthNumber,
            LastName = "Novák",
            FirstName = "Jan",
            FullName = "Novák Jan",
            VytvorenoKym = TestUsers.Operator,
        });
        detail!.Serie.Should().BeEmpty();
    }

    [Test]
    public async Task GetDetail_PatientWithSeries_ListsTheSeriesThatAreNotDeleted()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(
            TestData.Series(patient, "C1"),
            TestData.Series(patient, "C2", isArchived: true),
            TestData.Series(patient, "C3", isDeleted: true));

        PacientDetailDto? detail = await GetDetailAsync(patient.PacientID);

        detail!.Serie.Select(series => series.Name).Should().BeEquivalentTo("C1", "C2");
    }

    [Test]
    public async Task GetDetail_PatientWithSeries_ReturnsEachSeriesWithItsWorkflow()
    {
        Pacient patient = TestData.Patient();
        Uzivatel physicist = TestData.Physicist();
        await _database.SeedAsync(TestData.Series(patient, "C1", plannedBy: physicist, plannedAt: new DateTime(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc)));

        PacientDetailDto? detail = await GetDetailAsync(patient.PacientID);

        SerieListItemDto series = detail!.Serie.Should().ContainSingle().Subject;
        series.RodneCislo.Should().Be(TestData.BirthNumber);
        series.Workflow.Step5Planovani.Uzivatel.Should().Be(new UzivatelRefDto(physicist.UzivatelID, "Fiala Petr", UzivatelRole.Fyzik));
    }

    [Test]
    public async Task GetDetail_UnknownPatient_ReturnsNothing()
    {
        PacientDetailDto? detail = await GetDetailAsync(UnknownId);

        detail.Should().BeNull();
    }

    [Test]
    public async Task Create_NewPatient_IsSavedWithBirthNumberAndName()
    {
        await CreateAsync(new CreatePacientCommand(TestData.BirthNumber, "Novák", "Jan"));

        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.SingleAsync()).Should().BeEquivalentTo(new
        {
            RodneCislo = TestData.BirthNumber,
            LastName = "Novák",
            FirstName = "Jan",
            VytvorenoKym = TestUsers.Operator,
        });
    }

    [Test]
    public async Task Create_NewPatient_ReturnsTheSavedPatientWithIdentifier()
    {
        PacientDto created = await CreateAsync(new CreatePacientCommand(TestData.BirthNumber, "Novák", "Jan"));

        await using AppDbContext db = _database.CreateContext();
        Pacient stored = await db.Pacienti.SingleAsync();
        created.Should().BeEquivalentTo(new
        {
            stored.PacientID,
            LastName = "Novák",
            FirstName = "Jan",
            FullName = "Novák Jan",
            VytvorenoKym = TestUsers.Operator,
        });
    }

    [Test]
    public async Task Update_ExistingPatient_ReplacesTheNameAndKeepsTheBirthNumber()
    {
        Pacient patient = TestData.Patient(TestData.BirthNumber, "Novák", "Jan");
        await _database.SeedAsync(patient);

        PacientDto updated = await UpdateAsync(new UpdatePacientCommand(patient.PacientID, "Nováček", "Jan Pavel"));

        updated.Should().BeEquivalentTo(new { patient.PacientID, LastName = "Nováček", FirstName = "Jan Pavel", FullName = "Nováček Jan Pavel" });
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.SingleAsync()).Should().BeEquivalentTo(new
        {
            RodneCislo = TestData.BirthNumber,
            LastName = "Nováček",
            FirstName = "Jan Pavel",
        });
    }

    [Test]
    public async Task Update_ExistingPatient_RecordsWhoChangedIt()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(patient);
        _database.SignIn(TestUsers.Physicist);

        PacientDto updated = await UpdateAsync(new UpdatePacientCommand(patient.PacientID, "Nováček", "Jan"));

        updated.ZmenenoKym.Should().Be(TestUsers.Physicist);
        updated.VytvorenoKym.Should().Be(TestUsers.Operator);
    }

    [Test]
    public async Task Update_UnknownPatient_ThrowsNotFound()
    {
        Func<Task> update = () => UpdateAsync(new UpdatePacientCommand(UnknownId, "Nováček", "Jan"));

        await update.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Pacient 9999 not found");
    }

    [Test]
    public async Task Delete_PatientWithSeries_MarksEverySeriesOfThePatientAsDeleted()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(TestData.Series(patient, "C1"), TestData.Series(patient, "C2", isArchived: true));

        await DeleteAsync(patient.PacientID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.ToListAsync()).Should().OnlyContain(series => series.Odstraneno).And.HaveCount(2);
    }

    [Test]
    public async Task Delete_PatientWithSeries_KeepsThePatientRow()
    {
        Pacient patient = TestData.Patient();
        await _database.SeedAsync(TestData.Series(patient, "C1"));

        await DeleteAsync(patient.PacientID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.SingleAsync()).PacientID.Should().Be(patient.PacientID);
    }

    [Test]
    public async Task Delete_OnePatient_LeavesTheSeriesOfOtherPatientsUntouched()
    {
        Pacient patient = TestData.Patient();
        Pacient otherPatient = TestData.Patient(TestData.OtherBirthNumber, "Svobodová", "Marie");
        Serie otherSeries = TestData.Series(otherPatient, "C1");
        await _database.SeedAsync(TestData.Series(patient, "C1"), otherSeries);

        await DeleteAsync(patient.PacientID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync(series => series.SerieID == otherSeries.SerieID)).Odstraneno.Should().BeFalse();
    }

    [TestCase(0)]
    [TestCase(-1)]
    public async Task GetList_PageBelowOne_ReturnsTheFirstPage(int page)
    {
        await SeedNovakAndSvobodovaAsync();

        PagedResult<PacientDto> result = await GetListAsync(new GetPacientListQuery(Page: page));

        result.Page.Should().Be(1);
        result.Items.Should().HaveCount(2);
    }

    [Test]
    public async Task Create_BirthNumberOfExistingPatient_ReportsTheBirthNumberAndSavesNothing()
    {
        await SeedNovakAndSvobodovaAsync();

        Func<Task> create = () => CreateAsync(new CreatePacientCommand(TestData.BirthNumber, "Jiný", "Petr"));

        (await create.Should().ThrowAsync<RT_CareFlow.Application.Common.Exceptions.ValidationException>())
            .Which.Errors.Should().ContainKey("RodneCislo")
            .WhoseValue.Should().Equal($"Pacient s rodným číslem {TestData.BirthNumber} již existuje.");
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(2);
    }

    private async Task SeedNovakAndSvobodovaAsync() =>
        await _database.SeedAsync(
            TestData.Patient(TestData.BirthNumber, "Novák", "Jan"),
            TestData.Patient(TestData.OtherBirthNumber, "Svobodová", "Marie"));

    private async Task<PagedResult<PacientDto>> GetListAsync(GetPacientListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetPacientListHandler(db).Handle(query, CancellationToken.None);
    }

    private async Task<PacientDetailDto?> GetDetailAsync(int patientId)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetPacientDetailHandler(db).Handle(new GetPacientDetailQuery(patientId), CancellationToken.None);
    }

    private async Task<PacientDto> CreateAsync(CreatePacientCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new CreatePacientHandler(db).Handle(command, CancellationToken.None);
    }

    private async Task<PacientDto> UpdateAsync(UpdatePacientCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new UpdatePacientHandler(db).Handle(command, CancellationToken.None);
    }

    private async Task DeleteAsync(int patientId)
    {
        await using AppDbContext db = _database.CreateContext();
        await new DeletePacientHandler(db).Handle(new DeletePacientCommand(patientId), CancellationToken.None);
    }
}
