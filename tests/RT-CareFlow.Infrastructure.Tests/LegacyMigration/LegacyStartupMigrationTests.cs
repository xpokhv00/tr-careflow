using MediatR;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.LegacyMigration;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.LegacyMigration;

[TestFixture]
public class LegacyStartupMigrationTests
{
    private TestDatabase _database = null!;
    private Mock<ISender> _sender = null!;
    private string _folder = null!;

    [SetUp]
    public void SetUp()
    {
        _database = new TestDatabase();
        _sender = new Mock<ISender>();
        _sender
            .Setup(sender => sender.Send(It.IsAny<RunLegacyMigrationCommand>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(CompletedRun());
        _folder = Directory.CreateTempSubdirectory("rt-careflow-startup-tests-").FullName;
    }

    [TearDown]
    public void TearDown() => Directory.Delete(_folder, recursive: true);

    [Test]
    public async Task RunAsync_ScriptsInFolderAndNothingMigratedYet_MigratesThemInNameOrder()
    {
        File.WriteAllText(Path.Combine(_folder, "02-patients.sql"), "-- patients");
        File.WriteAllText(Path.Combine(_folder, "01-codebooks.sql"), "-- codebooks");
        File.WriteAllText(Path.Combine(_folder, "README.txt"), "not a script");

        await RunAsync(enabled: true);

        _sender.Verify(
            sender => sender.Send(
                It.Is<RunLegacyMigrationCommand>(command =>
                    command.Source == LegacyMigrationSource.Startup
                    && !command.DryRun
                    && command.Files.Select(file => file.FileName).SequenceEqual(new[] { "01-codebooks.sql", "02-patients.sql" })),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task RunAsync_SingleAccessDatabaseNextToScripts_MigratesOnlyTheDatabase()
    {
        File.WriteAllText(Path.Combine(_folder, "01-codebooks.sql"), "-- codebooks");
        File.WriteAllBytes(Path.Combine(_folder, "planovani.accdb"), [1, 2, 3]);

        await RunAsync(enabled: true);

        _sender.Verify(
            sender => sender.Send(
                It.Is<RunLegacyMigrationCommand>(command => command.Files.Single().FileName == "planovani.accdb"),
                It.IsAny<CancellationToken>()),
            Times.Once());
    }

    [Test]
    public async Task RunAsync_Disabled_DoesNothing()
    {
        File.WriteAllText(Path.Combine(_folder, "01-codebooks.sql"), "-- codebooks");

        await RunAsync(enabled: false);

        _sender.Verify(sender => sender.Send(It.IsAny<RunLegacyMigrationCommand>(), It.IsAny<CancellationToken>()), Times.Never());
    }

    [Test]
    public async Task RunAsync_EmptyFolder_DoesNothing()
    {
        await RunAsync(enabled: true);

        _sender.Verify(sender => sender.Send(It.IsAny<RunLegacyMigrationCommand>(), It.IsAny<CancellationToken>()), Times.Never());
    }

    [Test]
    public async Task RunAsync_LegacyDataAlreadyMigrated_DoesNotMigrateAgain()
    {
        File.WriteAllText(Path.Combine(_folder, "01-codebooks.sql"), "-- codebooks");
        await StoreRunAsync(LegacyMigrationStatus.CompletedWithIssues);

        await RunAsync(enabled: true);

        _sender.Verify(sender => sender.Send(It.IsAny<RunLegacyMigrationCommand>(), It.IsAny<CancellationToken>()), Times.Never());
    }

    [Test]
    public async Task RunAsync_OnlyFailedRunsSoFar_TriesAgain()
    {
        File.WriteAllText(Path.Combine(_folder, "01-codebooks.sql"), "-- codebooks");
        await StoreRunAsync(LegacyMigrationStatus.Failed);

        await RunAsync(enabled: true);

        _sender.Verify(sender => sender.Send(It.IsAny<RunLegacyMigrationCommand>(), It.IsAny<CancellationToken>()), Times.Once());
    }

    [Test]
    public async Task RunAsync_MigrationThrows_DoesNotStopTheApplicationFromStarting()
    {
        File.WriteAllText(Path.Combine(_folder, "01-codebooks.sql"), "-- codebooks");
        _sender
            .Setup(sender => sender.Send(It.IsAny<RunLegacyMigrationCommand>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("database is unavailable"));

        Func<Task> run = () => RunAsync(enabled: true);

        await run.Should().NotThrowAsync();
    }

    private async Task RunAsync(bool enabled)
    {
        await using AppDbContext db = _database.CreateContext();
        var options = new LegacyMigrationOptions
        {
            Startup = new LegacyStartupMigrationOptions { Enabled = enabled, SourceFolder = _folder },
        };
        var migration = new LegacyStartupMigration(
            _sender.Object, db, Options.Create(options), NullLogger<LegacyStartupMigration>.Instance);

        await migration.RunAsync();
    }

    private async Task StoreRunAsync(LegacyMigrationStatus status)
    {
        await using AppDbContext db = _database.CreateContext();
        db.LegacyMigrationRuns.Add(new LegacyMigrationRun
        {
            Source = LegacyMigrationSource.Startup,
            SourceFormat = LegacySourceFormat.SqlScripts,
            Status = status,
            StartedAt = new DateTime(2026, 11, 27, 8, 0, 0),
            StartedBy = "SYSTEM",
        });
        await db.SaveChangesAsync();
    }

    private static LegacyMigrationRunDto CompletedRun() => new(
        LegacyMigrationRunID: 1,
        DryRun: false,
        LegacyMigrationSource.Startup,
        LegacySourceFormat.SqlScripts,
        SourceFiles: [],
        LegacyMigrationStatus.Completed,
        StartedAt: new DateTime(2026, 11, 28, 9, 30, 0),
        FinishedAt: new DateTime(2026, 11, 28, 9, 30, 1),
        StartedBy: "SYSTEM",
        Entities: [],
        Issues: [],
        ErrorMessage: null);
}
