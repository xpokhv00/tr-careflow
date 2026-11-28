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
public class CodebookHandlersTests
{
    private const int UnknownId = 9999;

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task GetUsers_NoFilter_ReturnsEveryWorkerOrderedBySurnameThenFirstName()
    {
        await SeedWorkersAsync();

        IReadOnlyList<UzivatelDto> users = await GetUsersAsync(new GetUzivatelListQuery());

        users.Select(user => user.FullName).Should().Equal("Dvořáková Eva", "Fiala Petr", "Horák Adam", "Horák Tomáš");
    }

    [TestCase(UzivatelRole.Fyzik, new[] { "Fiala Petr", "Horák Tomáš" })]
    [TestCase(UzivatelRole.Lekar, new[] { "Dvořáková Eva", "Horák Adam" })]
    public async Task GetUsers_RoleFilter_ReturnsOnlyWorkersOfThatProfession(UzivatelRole role, string[] expected)
    {
        await SeedWorkersAsync();

        IReadOnlyList<UzivatelDto> users = await GetUsersAsync(new GetUzivatelListQuery(Role: role));

        users.Select(user => user.FullName).Should().Equal(expected);
        users.Should().OnlyContain(user => user.Role == role);
    }

    [TestCase(true, new[] { "Dvořáková Eva", "Fiala Petr", "Horák Adam" })]
    [TestCase(false, new[] { "Horák Tomáš" })]
    public async Task GetUsers_ActivityFilter_ReturnsOnlyActiveOrOnlyInactiveWorkers(bool isActive, string[] expected)
    {
        await SeedWorkersAsync();

        IReadOnlyList<UzivatelDto> users = await GetUsersAsync(new GetUzivatelListQuery(Aktivni: isActive));

        users.Select(user => user.FullName).Should().Equal(expected);
    }

    [Test]
    public async Task GetUsers_RoleAndActivityFilter_AppliesBoth()
    {
        await SeedWorkersAsync();

        IReadOnlyList<UzivatelDto> users = await GetUsersAsync(new GetUzivatelListQuery(UzivatelRole.Fyzik, Aktivni: true));

        users.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            LastName = "Fiala",
            FirstName = "Petr",
            FullName = "Fiala Petr",
            Role = UzivatelRole.Fyzik,
            Aktivni = true,
            VytvorenoKym = TestUsers.Operator,
        });
    }

    [Test]
    public async Task GetLocations_NoFilter_ReturnsEveryLocationOrderedByName()
    {
        await _database.SeedAsync(TestData.Location("prs - levý"), TestData.Location("hlava - mozek"), TestData.Location("krk", isActive: false));

        IReadOnlyList<LokalitaDto> locations = await GetLocationsAsync(new GetLokalitaListQuery());

        locations.Select(location => location.Name).Should().Equal("hlava - mozek", "krk", "prs - levý");
    }

    [TestCase(true, new[] { "hlava - mozek", "prs - levý" })]
    [TestCase(false, new[] { "krk" })]
    public async Task GetLocations_ActivityFilter_ReturnsOnlyActiveOrOnlyInactiveLocations(bool isActive, string[] expected)
    {
        await _database.SeedAsync(TestData.Location("prs - levý"), TestData.Location("hlava - mozek"), TestData.Location("krk", isActive: false));

        IReadOnlyList<LokalitaDto> locations = await GetLocationsAsync(new GetLokalitaListQuery(isActive));

        locations.Select(location => location.Name).Should().Equal(expected);
    }

    [Test]
    public async Task GetTechniques_NoFilter_ReturnsEveryTechniqueOrderedByNameWithItsSettings()
    {
        await _database.SeedAsync(
            TestData.Technique("VMAT", planningDays: 7, requiresVerification: true),
            TestData.Technique("3D-CRT", planningDays: 3, requiresVerification: false));

        IReadOnlyList<TechnikaDto> techniques = await GetTechniquesAsync(new GetTechnikaListQuery());

        techniques.Select(technique => (technique.Name, technique.PlanningDays, technique.RequiresVerification))
            .Should().Equal(("3D-CRT", 3, false), ("VMAT", 7, true));
    }

    [TestCase(true, "VMAT")]
    [TestCase(false, "Kobalt")]
    public async Task GetTechniques_ActivityFilter_ReturnsOnlyActiveOrOnlyInactiveTechniques(bool isActive, string expected)
    {
        await _database.SeedAsync(TestData.Technique("VMAT"), TestData.Technique("Kobalt", isActive: false));

        IReadOnlyList<TechnikaDto> techniques = await GetTechniquesAsync(new GetTechnikaListQuery(isActive));

        techniques.Select(technique => technique.Name).Should().Equal(expected);
    }

    [Test]
    public async Task GetAccelerators_NoFilter_ReturnsEveryAcceleratorOrderedByName()
    {
        await _database.SeedAsync(TestData.Accelerator("LU3"), TestData.Accelerator("LU1"), TestData.Accelerator("LU2", isActive: false));

        IReadOnlyList<UrychlovacDto> accelerators = await GetAcceleratorsAsync(new GetUrychlovacListQuery());

        accelerators.Select(accelerator => accelerator.Name).Should().Equal("LU1", "LU2", "LU3");
    }

    [TestCase(true, new[] { "LU1", "LU3" })]
    [TestCase(false, new[] { "LU2" })]
    public async Task GetAccelerators_ActivityFilter_ReturnsOnlyActiveOrOnlyInactiveAccelerators(bool isActive, string[] expected)
    {
        await _database.SeedAsync(TestData.Accelerator("LU3"), TestData.Accelerator("LU1"), TestData.Accelerator("LU2", isActive: false));

        IReadOnlyList<UrychlovacDto> accelerators = await GetAcceleratorsAsync(new GetUrychlovacListQuery(isActive));

        accelerators.Select(accelerator => accelerator.Name).Should().Equal(expected);
    }

    [Test]
    public async Task CreateAccelerator_NewItem_IsSavedAndReturnedWithIdentifier()
    {
        await using AppDbContext handlerDb = _database.CreateContext();

        UrychlovacDto created = await new CreateUrychlovacHandler(handlerDb)
            .Handle(new CreateUrychlovacCommand("LU4", "Halcyon", Aktivni: true), CancellationToken.None);

        await using AppDbContext db = _database.CreateContext();
        Urychlovac stored = await db.Urychlovace.SingleAsync();
        stored.Should().BeEquivalentTo(new { Name = "LU4", Note = "Halcyon", Aktivni = true, VytvorenoKym = TestUsers.Operator });
        created.Should().Be(new UrychlovacDto(stored.UrychlovacID, null, "LU4", "Halcyon", true));
    }

    [Test]
    public async Task UpdateAccelerator_ExistingItem_ReplacesItsValues()
    {
        Urychlovac accelerator = TestData.Accelerator("LU1", note: "TrueBeam");
        await _database.SeedAsync(accelerator);
        await using AppDbContext handlerDb = _database.CreateContext();

        UrychlovacDto updated = await new UpdateUrychlovacHandler(handlerDb)
            .Handle(new UpdateUrychlovacCommand(accelerator.UrychlovacID, "LU1 (odstaven)", null, Aktivni: false), CancellationToken.None);

        updated.Should().Be(new UrychlovacDto(accelerator.UrychlovacID, null, "LU1 (odstaven)", null, false));
        await using AppDbContext db = _database.CreateContext();
        (await db.Urychlovace.SingleAsync()).Should().BeEquivalentTo(new { Name = "LU1 (odstaven)", Note = (string?)null, Aktivni = false });
    }

    [Test]
    public async Task UpdateAccelerator_UnknownItem_ThrowsNotFound()
    {
        await using AppDbContext db = _database.CreateContext();
        var handler = new UpdateUrychlovacHandler(db);

        Func<Task> update = () => handler.Handle(new UpdateUrychlovacCommand(UnknownId, "LU9", null, Aktivni: true), CancellationToken.None);

        await update.Should().ThrowAsync<KeyNotFoundException>();
    }

    [Test]
    public async Task CreateTechnique_NewItem_IsSavedAndReturnedWithIdentifier()
    {
        await using AppDbContext handlerDb = _database.CreateContext();
        var command = new CreateTechnikaCommand("SBRT", "stereotaxe", PlanningDays: 10, Aktivni: true, RequiresVerification: true);

        TechnikaDto created = await new CreateTechnikaHandler(handlerDb).Handle(command, CancellationToken.None);

        await using AppDbContext db = _database.CreateContext();
        Technika stored = await db.Techniky.SingleAsync();
        stored.Should().BeEquivalentTo(new { Name = "SBRT", Note = "stereotaxe", PlanningDays = 10, Aktivni = true, RequiresVerification = true });
        created.Should().Be(new TechnikaDto(stored.TechnikaID, null, "SBRT", "stereotaxe", 10, true, true));
    }

    [Test]
    public async Task UpdateTechnique_ExistingItem_ReplacesItsValues()
    {
        Technika technique = TestData.Technique("IMRT", planningDays: 5, requiresVerification: true);
        await _database.SeedAsync(technique);
        await using AppDbContext handlerDb = _database.CreateContext();
        var command = new UpdateTechnikaCommand(technique.TechnikaID, "IMRT-SIB", "integrovaný boost", PlanningDays: null, Aktivni: false, RequiresVerification: false);

        TechnikaDto updated = await new UpdateTechnikaHandler(handlerDb).Handle(command, CancellationToken.None);

        updated.Should().Be(new TechnikaDto(technique.TechnikaID, null, "IMRT-SIB", "integrovaný boost", null, false, false));
        await using AppDbContext db = _database.CreateContext();
        (await db.Techniky.SingleAsync()).Should().BeEquivalentTo(new
        {
            Name = "IMRT-SIB",
            Note = "integrovaný boost",
            PlanningDays = (int?)null,
            Aktivni = false,
            RequiresVerification = false,
        });
    }

    [Test]
    public async Task UpdateTechnique_UnknownItem_ThrowsNotFound()
    {
        await using AppDbContext db = _database.CreateContext();
        var handler = new UpdateTechnikaHandler(db);
        var command = new UpdateTechnikaCommand(UnknownId, "SBRT", null, PlanningDays: 10, Aktivni: true, RequiresVerification: true);

        Func<Task> update = () => handler.Handle(command, CancellationToken.None);

        await update.Should().ThrowAsync<KeyNotFoundException>();
    }

    [Test]
    public async Task CreateLocation_NewItem_IsSavedAndReturnedWithIdentifier()
    {
        await using AppDbContext handlerDb = _database.CreateContext();

        LokalitaDto created = await new CreateLokalitaHandler(handlerDb)
            .Handle(new CreateLokalitaCommand("plíce - pravá", "horní lalok", Aktivni: true), CancellationToken.None);

        await using AppDbContext db = _database.CreateContext();
        Lokalita stored = await db.Lokality.SingleAsync();
        stored.Should().BeEquivalentTo(new { Name = "plíce - pravá", Note = "horní lalok", Aktivni = true });
        created.Should().Be(new LokalitaDto(stored.LokalitaID, null, "plíce - pravá", "horní lalok", true));
    }

    [Test]
    public async Task UpdateLocation_ExistingItem_ReplacesItsValues()
    {
        Lokalita location = TestData.Location("pánev - prostata");
        await _database.SeedAsync(location);
        await using AppDbContext handlerDb = _database.CreateContext();

        LokalitaDto updated = await new UpdateLokalitaHandler(handlerDb)
            .Handle(new UpdateLokalitaCommand(location.LokalitaID, "pánev - prostata a uzliny", "včetně lymfatik", Aktivni: false), CancellationToken.None);

        updated.Should().Be(new LokalitaDto(location.LokalitaID, null, "pánev - prostata a uzliny", "včetně lymfatik", false));
        await using AppDbContext db = _database.CreateContext();
        (await db.Lokality.SingleAsync()).Should().BeEquivalentTo(new { Name = "pánev - prostata a uzliny", Note = "včetně lymfatik", Aktivni = false });
    }

    [Test]
    public async Task UpdateLocation_UnknownItem_ThrowsNotFound()
    {
        await using AppDbContext db = _database.CreateContext();
        var handler = new UpdateLokalitaHandler(db);

        Func<Task> update = () => handler.Handle(new UpdateLokalitaCommand(UnknownId, "krk", null, Aktivni: true), CancellationToken.None);

        await update.Should().ThrowAsync<KeyNotFoundException>();
    }

    private async Task SeedWorkersAsync() =>
        await _database.SeedAsync(
            TestData.Physicist("Horák", "Tomáš", isActive: false),
            TestData.Doctor("Horák", "Adam"),
            TestData.Physicist("Fiala", "Petr"),
            TestData.Doctor("Dvořáková", "Eva"));

    private async Task<IReadOnlyList<UzivatelDto>> GetUsersAsync(GetUzivatelListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetUzivatelListHandler(db).Handle(query, CancellationToken.None);
    }

    private async Task<IReadOnlyList<LokalitaDto>> GetLocationsAsync(GetLokalitaListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetLokalitaListHandler(db).Handle(query, CancellationToken.None);
    }

    private async Task<IReadOnlyList<TechnikaDto>> GetTechniquesAsync(GetTechnikaListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetTechnikaListHandler(db).Handle(query, CancellationToken.None);
    }

    private async Task<IReadOnlyList<UrychlovacDto>> GetAcceleratorsAsync(GetUrychlovacListQuery query)
    {
        await using AppDbContext db = _database.CreateContext();
        return await new GetUrychlovacListHandler(db).Handle(query, CancellationToken.None);
    }
}
