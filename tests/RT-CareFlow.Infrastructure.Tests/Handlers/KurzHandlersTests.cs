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
public class KurzHandlersTests
{
    private const int UnknownId = 9999;

    private TestDatabase _database = null!;
    private Serie _series = null!;
    private Lokalita _location = null!;
    private Technika _technique = null!;
    private Urychlovac _accelerator = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _series = TestData.Series(TestData.Patient(), "C1");
        _location = TestData.Location("pánev - prostata");
        _technique = TestData.Technique("IMRT");
        _accelerator = TestData.Accelerator("LU2");
        await _database.SeedAsync(_series, _location, _technique, _accelerator);
    }

    [Test]
    public async Task GetList_SeriesWithActiveAndDeletedCourses_ReturnsTheActiveOnes()
    {
        await _database.SeedAsync(
            TestData.Course(_series, "C1.1"),
            TestData.Course(_series, "C1.2"),
            TestData.Course(_series, "C1.3", isActive: false));

        IReadOnlyList<KurzDto> courses = await GetListAsync(new GetKurzListQuery(_series.SerieID));

        courses.Select(course => course.Name).Should().BeEquivalentTo("C1.1", "C1.2");
    }

    [Test]
    public async Task GetList_DeletedCoursesRequested_ReturnsOnlyTheDeletedOnes()
    {
        await _database.SeedAsync(TestData.Course(_series, "C1.1"), TestData.Course(_series, "C1.3", isActive: false));

        IReadOnlyList<KurzDto> courses = await GetListAsync(new GetKurzListQuery(_series.SerieID, Archived: true));

        courses.Should().ContainSingle().Which.Should().BeEquivalentTo(new { Name = "C1.3", Aktivni = false });
    }

    [Test]
    public async Task GetList_CoursesOfAnotherSeries_AreNotReturned()
    {
        Serie otherSeries = TestData.Series(_series.Pacient, "C2");
        await _database.SeedAsync(TestData.Course(_series, "C1.1"), TestData.Course(otherSeries, "C2.1"));

        IReadOnlyList<KurzDto> courses = await GetListAsync(new GetKurzListQuery(_series.SerieID));

        courses.Select(course => course.Name).Should().Equal("C1.1");
    }

    [Test]
    public async Task GetList_CourseWithCodebookItems_CarriesTheirNames()
    {
        await _database.SeedAsync(TestData.Course(_series, "C1.1", _location, _technique, _accelerator));

        IReadOnlyList<KurzDto> courses = await GetListAsync(new GetKurzListQuery(_series.SerieID));

        courses.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            LokalitaName = "pánev - prostata",
            TechnikaName = "IMRT",
            UrychlovacName = "LU2",
        });
    }

    [Test]
    public async Task GetDetail_ExistingCourse_ReturnsItWithCodebookNames()
    {
        Kurz course = TestData.Course(_series, "C1.1", _location, _technique, _accelerator, isPlanned: true, note: "boost");
        await _database.SeedAsync(course);

        KurzDto? detail = await GetDetailAsync(course.KurzID);

        detail.Should().BeEquivalentTo(new
        {
            course.KurzID,
            _series.SerieID,
            Name = "C1.1",
            LokalitaID = (int?)_location.LokalitaID,
            LokalitaName = "pánev - prostata",
            TechnikaID = (int?)_technique.TechnikaID,
            TechnikaName = "IMRT",
            UrychlovacID = (int?)_accelerator.UrychlovacID,
            UrychlovacName = "LU2",
            Naplanovano = true,
            Overeno = false,
            Aktivni = true,
            Note = "boost",
        });
    }

    [Test]
    public async Task GetDetail_DeletedCourse_IsStillReturned()
    {
        Kurz course = TestData.Course(_series, "C1.1", isActive: false);
        await _database.SeedAsync(course);

        KurzDto? detail = await GetDetailAsync(course.KurzID);

        detail.Should().NotBeNull();
        detail!.Aktivni.Should().BeFalse();
    }

    [Test]
    public async Task GetDetail_UnknownCourse_ReturnsNothing()
    {
        KurzDto? detail = await GetDetailAsync(UnknownId);

        detail.Should().BeNull();
    }

    [Test]
    public async Task Create_NewCourse_IsSavedAsActiveCourseOfTheSeries()
    {
        var command = new CreateKurzCommand(
            _series.SerieID, "C1.1", _location.LokalitaID, _technique.TechnikaID, _accelerator.UrychlovacID, Naplanovano: true, Overeno: false, Note: "boost");

        await CreateAsync(command);

        await using AppDbContext db = _database.CreateContext();
        (await db.Kurzy.SingleAsync()).Should().BeEquivalentTo(new
        {
            _series.SerieID,
            Name = "C1.1",
            LokalitaID = (int?)_location.LokalitaID,
            TechnikaID = (int?)_technique.TechnikaID,
            UrychlovacID = (int?)_accelerator.UrychlovacID,
            Naplanovano = true,
            Overeno = false,
            Aktivni = true,
            Note = "boost",
            VytvorenoKym = TestUsers.Operator,
        });
    }

    [Test]
    public async Task Create_NewCourse_ReturnsItWithIdentifierAndCodebookNames()
    {
        var command = new CreateKurzCommand(
            _series.SerieID, "C1.1", _location.LokalitaID, _technique.TechnikaID, _accelerator.UrychlovacID, Naplanovano: false, Overeno: false, Note: null);

        KurzDto created = await CreateAsync(command);

        await using AppDbContext db = _database.CreateContext();
        created.KurzID.Should().Be((await db.Kurzy.SingleAsync()).KurzID);
        created.Should().BeEquivalentTo(new { LokalitaName = "pánev - prostata", TechnikaName = "IMRT", UrychlovacName = "LU2" });
    }

    [Test]
    public async Task Create_CourseWithoutCodebookItems_IsSavedWithoutThem()
    {
        var command = new CreateKurzCommand(_series.SerieID, "C1.1", null, null, null, Naplanovano: false, Overeno: false, Note: null);

        KurzDto created = await CreateAsync(command);

        created.Should().BeEquivalentTo(new
        {
            LokalitaID = (int?)null,
            LokalitaName = (string?)null,
            TechnikaID = (int?)null,
            UrychlovacID = (int?)null,
        });
    }

    [Test]
    public async Task Update_ExistingCourse_ReplacesItsValues()
    {
        Kurz course = TestData.Course(_series, "C1.1");
        await _database.SeedAsync(course);
        var command = new UpdateKurzCommand(
            course.KurzID, "C1.1b", _location.LokalitaID, _technique.TechnikaID, _accelerator.UrychlovacID, Naplanovano: true, Overeno: true, Note: "ověřeno fantomem");

        KurzDto updated = await UpdateAsync(command);

        updated.Should().BeEquivalentTo(new { Name = "C1.1b", LokalitaName = "pánev - prostata", TechnikaName = "IMRT", UrychlovacName = "LU2" });
        await using AppDbContext db = _database.CreateContext();
        (await db.Kurzy.SingleAsync()).Should().BeEquivalentTo(new
        {
            Name = "C1.1b",
            LokalitaID = (int?)_location.LokalitaID,
            TechnikaID = (int?)_technique.TechnikaID,
            UrychlovacID = (int?)_accelerator.UrychlovacID,
            Naplanovano = true,
            Overeno = true,
            Note = "ověřeno fantomem",
        });
    }

    [Test]
    public async Task Update_CodebookItemsCleared_RemovesThemFromTheCourse()
    {
        Kurz course = TestData.Course(_series, "C1.1", _location, _technique, _accelerator);
        await _database.SeedAsync(course);
        var command = new UpdateKurzCommand(course.KurzID, "C1.1", null, null, null, Naplanovano: false, Overeno: false, Note: null);

        KurzDto updated = await UpdateAsync(command);

        updated.Should().BeEquivalentTo(new
        {
            LokalitaID = (int?)null,
            LokalitaName = (string?)null,
            TechnikaID = (int?)null,
            TechnikaName = (string?)null,
            UrychlovacID = (int?)null,
            UrychlovacName = (string?)null,
        });
    }

    [Test]
    public async Task Update_UnknownCourse_ThrowsNotFound()
    {
        var command = new UpdateKurzCommand(UnknownId, "C1.1", null, null, null, Naplanovano: false, Overeno: false, Note: null);

        Func<Task> update = () => UpdateAsync(command);

        await update.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Kurz 9999 not found");
    }

    [Test]
    public async Task Delete_ActiveCourse_IsMarkedInactiveAndKeptInTheDatabase()
    {
        Kurz course = TestData.Course(_series, "C1.1");
        await _database.SeedAsync(course);

        await DeleteAsync(course.KurzID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Kurzy.SingleAsync()).Should().BeEquivalentTo(new { course.KurzID, Name = "C1.1", Aktivni = false });
    }

    [Test]
    public async Task Delete_UnknownCourse_ThrowsNotFound()
    {
        Func<Task> delete = () => DeleteAsync(UnknownId);

        await delete.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Kurz 9999 not found");
    }

    [Test]
    public async Task Restore_DeletedCourse_IsActiveAgain()
    {
        Kurz course = TestData.Course(_series, "C1.1", isActive: false);
        await _database.SeedAsync(course);

        await RestoreAsync(course.KurzID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Kurzy.SingleAsync()).Aktivni.Should().BeTrue();
    }

    [Test]
    public async Task Restore_UnknownCourse_ThrowsNotFound()
    {
        Func<Task> restore = () => RestoreAsync(UnknownId);

        await restore.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Kurz 9999 not found");
    }

    private async Task<IReadOnlyList<KurzDto>> GetListAsync(GetKurzListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetKurzListHandler(db).Handle(query, CancellationToken.None);
    }

    private async Task<KurzDto?> GetDetailAsync(int courseId)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetKurzDetailHandler(db).Handle(new GetKurzDetailQuery(courseId), CancellationToken.None);
    }

    private async Task<KurzDto> CreateAsync(CreateKurzCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new CreateKurzHandler(db).Handle(command, CancellationToken.None);
    }

    private async Task<KurzDto> UpdateAsync(UpdateKurzCommand command)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new UpdateKurzHandler(db).Handle(command, CancellationToken.None);
    }

    private async Task DeleteAsync(int courseId)
    {
        await using AppDbContext db = _database.CreateContext();
        await new DeleteKurzHandler(db).Handle(new DeleteKurzCommand(courseId), CancellationToken.None);
    }

    private async Task RestoreAsync(int courseId)
    {
        await using AppDbContext db = _database.CreateContext();
        await new RestoreKurzHandler(db).Handle(new RestoreKurzCommand(courseId), CancellationToken.None);
    }
}
