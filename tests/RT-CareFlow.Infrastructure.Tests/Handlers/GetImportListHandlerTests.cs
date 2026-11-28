using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class GetImportListHandlerTests
{
    private static readonly DateTime s_monday = new(2026, 11, 23, 8, 0, 0, DateTimeKind.Utc);

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task Handle_NoFilter_ReturnsEveryRowNewestFirst()
    {
        await _database.SeedAsync(
            TestData.ImportRow(ImportStav.Zpracovano, courseId: "C1.1", receivedAt: s_monday),
            TestData.ImportRow(ImportStav.Prijato, courseId: "C3.1", receivedAt: s_monday.AddDays(2)),
            TestData.ImportRow(ImportStav.Chyba, courseId: "C2.1", receivedAt: s_monday.AddDays(1)));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Select(row => row.CourseId).Should().Equal("C3.1", "C2.1", "C1.1");
        result.TotalCount.Should().Be(3);
    }

    [Test]
    public async Task Handle_RowsReceivedAtTheSameTime_ReturnsTheLaterStoredFirst()
    {
        await _database.SeedAsync(TestData.ImportRow(courseId: "C1.1", receivedAt: s_monday));
        await _database.SeedAsync(TestData.ImportRow(courseId: "C2.1", receivedAt: s_monday));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Select(row => row.CourseId).Should().Equal("C2.1", "C1.1");
    }

    [Test]
    public async Task Handle_StateFilter_ReturnsOnlyTheRowsInThatState()
    {
        await _database.SeedAsync(
            TestData.ImportRow(ImportStav.Prijato, courseId: "C1.1"),
            TestData.ImportRow(ImportStav.Zpracovano, courseId: "C2.1"),
            TestData.ImportRow(ImportStav.Prijato, courseId: "C3.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(ImportStav.Prijato));

        result.Items.Select(row => row.CourseId).Should().BeEquivalentTo("C1.1", "C3.1");
        result.TotalCount.Should().Be(2);
    }

    [Test]
    public async Task Handle_NoStateFilter_ReturnsRowsInEveryState()
    {
        await _database.SeedAsync(
            TestData.ImportRow(ImportStav.Prijato, courseId: "C1.1"),
            TestData.ImportRow(ImportStav.Zamitnuto, courseId: "C2.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.TotalCount.Should().Be(2);
    }

    [Test]
    public async Task Handle_BatchFilter_ReturnsOnlyTheRowsOfThatBatch()
    {
        ImportDavka batch = TestData.ImportBatch(batchName: "request-42");
        ImportDavka otherBatch = TestData.ImportBatch(batchName: "request-43");
        await _database.SeedAsync(batch, otherBatch);
        await _database.SeedAsync(
            TestData.ImportRow(courseId: "C1.1", batchId: batch.ImportDavkaID),
            TestData.ImportRow(courseId: "C2.1", batchId: otherBatch.ImportDavkaID),
            TestData.ImportRow(courseId: "C3.1", batchId: null));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null, ImportDavkaId: batch.ImportDavkaID));

        result.Items.Should().ContainSingle().Which.CourseId.Should().Be("C1.1");
    }

    [Test]
    public async Task Handle_StoredRow_ReturnsItsValues()
    {
        ImportZaznam row = TestData.ImportRow(
            ImportStav.Chyba, courseId: "C2.1", ctSimDate: new DateOnly(2026, 11, 30), receivedAt: s_monday, result: "Chyba při zpracování");
        await _database.SeedAsync(row);

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            row.ImportZaznamID,
            Zdroj = TestData.ImportSource,
            DavkaID = TestData.ImportBatchName,
            RodneCislo = TestData.BirthNumber,
            LastName = "Novák",
            FirstName = "Jan",
            CourseId = "C2.1",
            CtSimDatum = new DateOnly(2026, 11, 30),
            Stav = ImportStav.Chyba,
            Vysledek = "Chyba při zpracování",
            PrijatoDatumCas = s_monday,
        });
    }

    [Test]
    public async Task Handle_RowOfUnknownPatient_PreviewsThatPatientAndSeriesWillBeCreated()
    {
        await _database.SeedAsync(TestData.ImportRow(courseId: "C2.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(new { PacientExistuje = false, SerieExistuje = false });
    }

    [Test]
    public async Task Handle_RowOfKnownPatientWithoutThatSeries_PreviewsThatOnlyTheSeriesWillBeCreated()
    {
        await _database.SeedAsync(TestData.Series(TestData.Patient(), "C1"), TestData.ImportRow(courseId: "C2.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(new { PacientExistuje = true, SerieExistuje = false });
    }

    [Test]
    public async Task Handle_RowOfSeriesAndCourseThatAlreadyExist_PreviewsTheDuplicate()
    {
        Serie series = TestData.Series(TestData.Patient(), "C2");
        await _database.SeedAsync(series, TestData.Course(series, "C2.1"), TestData.ImportRow(courseId: "C2.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(
            new { PacientExistuje = true, SerieExistuje = true, KurzExistuje = true });
    }

    [Test]
    public async Task Handle_RowOfFurtherCourseOfSeriesThatAlreadyExists_PreviewsThatOnlyTheCourseWillBeCreated()
    {
        Serie series = TestData.Series(TestData.Patient(), "C2");
        await _database.SeedAsync(series, TestData.Course(series, "C2.1"), TestData.ImportRow(courseId: "C2.2"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(
            new { PacientExistuje = true, SerieExistuje = true, KurzExistuje = false });
    }

    [Test]
    public async Task Handle_RowNamingOnlyTheSeriesThatAlreadyExists_PreviewsTheDuplicate()
    {
        await _database.SeedAsync(TestData.Series(TestData.Patient(), "C2"), TestData.ImportRow(courseId: "C2"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(
            new { PacientExistuje = true, SerieExistuje = true, KurzExistuje = true });
    }

    [Test]
    public async Task Handle_RowOfSeriesThatDoesNotExist_PreviewsNoExistingCourse()
    {
        await _database.SeedAsync(TestData.Patient(), TestData.ImportRow(courseId: "C2.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.KurzExistuje.Should().BeFalse();
    }

    [Test]
    public async Task Handle_RowOfSeriesThatWasDeleted_PreviewsThatTheSeriesWillBeCreated()
    {
        await _database.SeedAsync(TestData.Series(TestData.Patient(), "C2", isDeleted: true), TestData.ImportRow(courseId: "C2.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(new { PacientExistuje = true, SerieExistuje = false });
    }

    [Test]
    public async Task Handle_SeriesOfTheSameNameBelongsToAnotherPatient_DoesNotPreviewDuplicate()
    {
        Pacient otherPatient = TestData.Patient(TestData.OtherBirthNumber, "Svobodová", "Marie");
        await _database.SeedAsync(TestData.Patient(), TestData.Series(otherPatient, "C2"), TestData.ImportRow(courseId: "C2.1"));

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null));

        result.Items.Should().ContainSingle().Which.Should().BeEquivalentTo(new { PacientExistuje = true, SerieExistuje = false });
    }

    [Test]
    public async Task Handle_SecondPage_ReturnsTheRemainingRowsAndTheTotalCount()
    {
        await SeedRowsAsync(5);

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null, Page: 2, PageSize: 2));

        result.Items.Select(row => row.CourseId).Should().Equal("C3.1", "C2.1");
        result.Should().BeEquivalentTo(new { TotalCount = 5, Page = 2, PageSize = 2 });
    }

    [TestCase(0)]
    [TestCase(-3)]
    public async Task Handle_PageBelowOne_ReturnsTheFirstPage(int page)
    {
        await SeedRowsAsync(3);

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null, Page: page, PageSize: 2));

        result.Page.Should().Be(1);
        result.Items.Select(row => row.CourseId).Should().Equal("C5.1", "C4.1");
    }

    [TestCase(0, 1)]
    [TestCase(-10, 1)]
    [TestCase(500, 500)]
    [TestCase(501, 500)]
    public async Task Handle_PageSizeOutOfRange_IsLimitedToOneToFiveHundred(int requested, int expected)
    {
        await SeedRowsAsync(2);

        PagedResult<ImportZaznamDto> result = await HandleAsync(new GetImportListQuery(Stav: null, PageSize: requested));

        result.PageSize.Should().Be(expected);
        result.Items.Should().HaveCount(Math.Min(expected, 2));
    }

    /// <summary>Seeds rows for the courses C5.1, C4.1 … counting down, the highest number being the newest.</summary>
    private async Task SeedRowsAsync(int count)
    {
        const int NewestNumber = 5;
        object[] rows = Enumerable.Range(0, count)
            .Select(index => (object)TestData.ImportRow(courseId: $"C{NewestNumber - index}.1", receivedAt: s_monday.AddHours(-index)))
            .ToArray();
        await _database.SeedAsync(rows);
    }

    private async Task<PagedResult<ImportZaznamDto>> HandleAsync(GetImportListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetImportListHandler(db).Handle(query, CancellationToken.None);
    }
}
