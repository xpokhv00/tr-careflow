using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Application.LegacyMigration.Reading.SqlScripts;
using RT_CareFlow.Application.LegacyMigration.Reporting;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.LegacyMigration;

[TestFixture]
public class RunLegacyMigrationHandlerTests
{
    private const string PatientScript = """
        INSERT INTO dbo.Pacient (PacientID, RodneCislo, Prijmeni, Jmeno, VytvorenoDatumCas)
        VALUES (38382, '1301112203', N'Kowalski', N'Zdeněk', '2026-08-31 14:00:25');
        INSERT INTO dbo.Serie (SerieID, PacientID, Nazev, Archivovano, Odstraneno, VytvorenoDatumCas)
        VALUES (38382, 38382, N'C1', 0, 0, '2026-08-31 14:00:25');
        """;

    private static readonly DateTimeOffset s_now = new(2026, 11, 28, 9, 30, 0, TimeSpan.Zero);

    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase();

    [Test]
    public async Task Handle_ValidScripts_SavesTheDataAndRecordsTheRun()
    {
        LegacyMigrationRunDto result = await HandleAsync(Command(dryRun: false, Script("data.sql", PatientScript)));

        result.Should().BeEquivalentTo(new
        {
            DryRun = false,
            Source = LegacyMigrationSource.Upload,
            SourceFormat = LegacySourceFormat.SqlScripts,
            SourceFiles = new[] { "data.sql" },
            Status = LegacyMigrationStatus.Completed,
            StartedAt = s_now.UtcDateTime,
            FinishedAt = s_now.UtcDateTime,
            StartedBy = TestUsers.Operator,
            ErrorMessage = (string?)null,
        });
        result.LegacyMigrationRunID.Should().NotBeNull();
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(1);
        (await db.Serie.CountAsync()).Should().Be(1);
        (await db.LegacyMigrationRuns.SingleAsync()).Status.Should().Be(LegacyMigrationStatus.Completed);
    }

    [Test]
    public async Task Handle_DryRun_ReportsWhatWouldHappenButSavesNothing()
    {
        LegacyMigrationRunDto result = await HandleAsync(Command(dryRun: true, Script("data.sql", PatientScript)));

        result.DryRun.Should().BeTrue();
        result.LegacyMigrationRunID.Should().BeNull();
        result.Status.Should().Be(LegacyMigrationStatus.Completed);
        result.Entities.Single(summary => summary.Entity == LegacyEntityType.Pacient).Created.Should().Be(1);
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        (await db.LegacyMigrationRuns.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task Handle_DataWithIssues_CompletesWithIssuesAndKeepsThemInTheHistory()
    {
        const string Sql = "INSERT INTO dbo.Pacient (PacientID, RodneCislo, Prijmeni, Jmeno) VALUES (38504, '333333', N't', N't');";

        LegacyMigrationRunDto result = await HandleAsync(Command(dryRun: false, Script("data.sql", Sql)));

        result.Status.Should().Be(LegacyMigrationStatus.CompletedWithIssues);
        result.Issues.Should().ContainSingle().Which.Code.Should().Be(LegacyIssueCode.InvalidBirthNumber);
        await using AppDbContext db = _database.CreateContext();
        LegacyMigrationRunDto stored = LegacyMigrationRunDto.FromEntity(await db.LegacyMigrationRuns.SingleAsync());
        stored.Issues.Should().BeEquivalentTo(result.Issues);
        stored.Entities.Should().BeEquivalentTo(result.Entities);
    }

    [Test]
    public async Task Handle_SourceThatCannotBeRead_RecordsFailedRunAndSavesNoData()
    {
        LegacyMigrationRunDto result = await HandleAsync(Command(dryRun: false, Script("data.sql", "INSERT INTO Pacient (PacientID) VALUES (1, 2);")));

        result.Status.Should().Be(LegacyMigrationStatus.Failed);
        result.ErrorMessage.Should().StartWith("Soubor data.sql: Řádek 1:");
        result.Entities.Should().BeEmpty();
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.LegacyMigrationRuns.SingleAsync()).Status.Should().Be(LegacyMigrationStatus.Failed);
    }

    [Test]
    public async Task Handle_FailedDryRun_IsNotRecorded()
    {
        LegacyMigrationRunDto result = await HandleAsync(Command(dryRun: true, Script("schema.sql", "CREATE TABLE dbo.Kurz (KurzID INT);")));

        result.Status.Should().Be(LegacyMigrationStatus.Failed);
        await using AppDbContext db = _database.CreateContext();
        (await db.LegacyMigrationRuns.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task GetRuns_SeveralRuns_ReturnsNewestFirst()
    {
        await using (AppDbContext seed = _database.CreateContext())
        {
            seed.LegacyMigrationRuns.AddRange(
                Run(LegacyMigrationSource.Startup, new DateTime(2026, 11, 27, 8, 0, 0)),
                Run(LegacyMigrationSource.Upload, new DateTime(2026, 11, 28, 8, 0, 0)));
            await seed.SaveChangesAsync();
        }

        await using AppDbContext db = _database.CreateContext();
        IReadOnlyList<LegacyMigrationRunDto> runs = await new GetLegacyMigrationRunsHandler(db)
            .Handle(new GetLegacyMigrationRunsQuery(), CancellationToken.None);

        runs.Select(run => run.Source).Should().Equal(LegacyMigrationSource.Upload, LegacyMigrationSource.Startup);
    }

    [Test]
    public void Validator_NoFiles_IsInvalid()
    {
        var validator = new RunLegacyMigrationValidator([new SqlScriptLegacyDatasetReader()]);

        FluentValidation.Results.ValidationResult result = validator.Validate(Command(dryRun: false));

        result.Errors.Should().ContainSingle().Which.ErrorMessage.Should().Be("Nebyl nahrán žádný soubor.");
    }

    [Test]
    public void Validator_FilesNoReaderUnderstands_IsInvalid()
    {
        var validator = new RunLegacyMigrationValidator([new SqlScriptLegacyDatasetReader()]);

        FluentValidation.Results.ValidationResult result = validator.Validate(Command(dryRun: false, Script("pacienti.csv", "a;b")));

        result.Errors.Should().ContainSingle().Which.ErrorMessage.Should().StartWith("Nepodporovaný formát.");
    }

    [Test]
    public void Validator_SupportedFiles_IsValid()
    {
        var validator = new RunLegacyMigrationValidator([new SqlScriptLegacyDatasetReader()]);

        validator.Validate(Command(dryRun: false, Script("data.sql", PatientScript))).IsValid.Should().BeTrue();
    }

    private async Task<LegacyMigrationRunDto> HandleAsync(RunLegacyMigrationCommand command)
    {
        var clock = new Mock<TimeProvider>();
        clock.Setup(provider => provider.GetUtcNow()).Returns(s_now);
        var currentUser = new Mock<ICurrentUserService>();
        currentUser.Setup(user => user.UserName).Returns(TestUsers.Operator);

        await using AppDbContext db = _database.CreateContext();
        var handler = new RunLegacyMigrationHandler(
            db,
            new ILegacyDatasetReader[] { new SqlScriptLegacyDatasetReader() },
            new LegacyDatasetMigrator(db, clock.Object, Options.Create(new LegacyMigrationOptions())),
            currentUser.Object,
            clock.Object,
            NullLogger<RunLegacyMigrationHandler>.Instance);

        return await handler.Handle(command, CancellationToken.None);
    }

    private static RunLegacyMigrationCommand Command(bool dryRun, params LegacySourceFile[] files) =>
        new(LegacyMigrationSource.Upload, files, dryRun);

    private static LegacySourceFile Script(string fileName, string sql) => new(fileName, Encoding.UTF8.GetBytes(sql));

    private static LegacyMigrationRun Run(LegacyMigrationSource source, DateTime startedAt) => new()
    {
        Source = source,
        SourceFormat = LegacySourceFormat.SqlScripts,
        Status = LegacyMigrationStatus.Completed,
        StartedAt = startedAt,
        StartedBy = TestUsers.Operator,
    };
}
