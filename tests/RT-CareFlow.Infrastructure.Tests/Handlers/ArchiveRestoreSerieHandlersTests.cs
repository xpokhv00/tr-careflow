using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Handlers;

[TestFixture]
public class ArchiveRestoreSerieHandlersTests
{
    private const int UnknownId = 9999;

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task Archive_CurrentSeries_MovesItToTheArchive()
    {
        Serie series = TestData.Series(TestData.Patient(), isArchived: false);
        await _database.SeedAsync(series);

        await ArchiveAsync(series.SerieID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Archivovano.Should().BeTrue();
    }

    [Test]
    public async Task Archive_OneOfSeveralSeries_LeavesTheOthersWhereTheyWere()
    {
        Pacient patient = TestData.Patient();
        Serie archived = TestData.Series(patient, "C1");
        Serie current = TestData.Series(patient, "C2");
        await _database.SeedAsync(archived, current);

        await ArchiveAsync(archived.SerieID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync(serie => serie.SerieID == current.SerieID)).Archivovano.Should().BeFalse();
    }

    [Test]
    public async Task Archive_UnknownSeries_ThrowsNotFound()
    {
        Func<Task> archive = () => ArchiveAsync(UnknownId);

        await archive.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Serie 9999 not found");
    }

    [Test]
    public async Task Restore_ArchivedSeries_TakesItOutOfTheArchive()
    {
        Serie series = TestData.Series(TestData.Patient(), isArchived: true);
        await _database.SeedAsync(series);

        await RestoreAsync(series.SerieID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Archivovano.Should().BeFalse();
    }

    [Test]
    public async Task Restore_ArchivedSeries_KeepsItsOtherValues()
    {
        Serie series = TestData.Series(TestData.Patient(), "C1", treatmentStart: new DateOnly(2026, 12, 7), isArchived: true, note: "ukončeno");
        await _database.SeedAsync(series);

        await RestoreAsync(series.SerieID);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Should().BeEquivalentTo(new
        {
            Name = "C1",
            ZahajeniDatum = new DateOnly(2026, 12, 7),
            Note = "ukončeno",
            Odstraneno = false,
        });
    }

    [Test]
    public async Task Restore_UnknownSeries_ThrowsNotFound()
    {
        Func<Task> restore = () => RestoreAsync(UnknownId);

        await restore.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Serie 9999 not found");
    }

    private async Task ArchiveAsync(int seriesId)
    {
        await using AppDbContext db = _database.CreateContext();
        await new ArchiveSerieHandler(db).Handle(new ArchiveSerieCommand(seriesId), CancellationToken.None);
    }

    private async Task RestoreAsync(int seriesId)
    {
        await using AppDbContext db = _database.CreateContext();
        await new RestoreSerieHandler(db).Handle(new RestoreSerieCommand(seriesId), CancellationToken.None);
    }
}
