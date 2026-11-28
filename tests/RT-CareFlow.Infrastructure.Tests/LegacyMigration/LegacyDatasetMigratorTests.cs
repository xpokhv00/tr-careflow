using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Application.LegacyMigration.Reporting;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.LegacyMigration;

[TestFixture]
public class LegacyDatasetMigratorTests
{
    /// <summary>The audit name written by the scripts of the application, for example <c>seed.sql</c>.</summary>
    private const string ScriptActor = "SYSTEM";

    private static readonly DateTimeOffset s_migrationTime = new(2026, 11, 28, 9, 30, 0, TimeSpan.Zero);

    private TestDatabase _database = null!;
    private Mock<TimeProvider> _clock = null!;

    [SetUp]
    public void SetUp()
    {
        _database = new TestDatabase();
        _clock = new Mock<TimeProvider>();
        _clock.Setup(clock => clock.GetUtcNow()).Returns(s_migrationTime);
    }

    [Test]
    public async Task MigrateAsync_EmptyDatabase_CreatesEveryRecordWithItsLegacyId()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithAccelerator(3)
            .WithTechnique(2)
            .WithLocation(80)
            .WithPhysicist(30)
            .WithDoctor(7)
            .WithPatient(38382)
            .WithSeries(38382, patientId: 38382)
            .WithCourse(46917, seriesId: 38382, locationId: 80, techniqueId: 2, acceleratorId: 3)
            .Build();

        LegacyMigrationReport report = await MigrateAsync(dataset);

        report.Issues.Should().BeEmpty();
        report.Entities.Should().OnlyContain(summary => summary.Created == summary.Read && summary.Updated == 0 && summary.Skipped == 0);
        await using AppDbContext db = _database.CreateContext();
        (await db.Urychlovace.SingleAsync()).LegacyID.Should().Be(3);
        (await db.Techniky.SingleAsync()).LegacyID.Should().Be(2);
        (await db.Lokality.SingleAsync()).LegacyID.Should().Be(80);
        (await db.Pacienti.SingleAsync()).LegacyID.Should().Be(38382);
        (await db.Serie.SingleAsync()).LegacyID.Should().Be(38382);
        (await db.Kurzy.SingleAsync()).LegacyID.Should().Be(46917);
    }

    [Test]
    public async Task MigrateAsync_PhysicistAndDoctorSharingLegacyId_BecomeTwoUsersToldApartByRole()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPhysicist(7, "K-anonym", "Pavel")
            .WithDoctor(7, "B-anonym", "Lukáš")
            .Build();

        await MigrateAsync(dataset);

        await using AppDbContext db = _database.CreateContext();
        List<Uzivatel> users = await db.Uzivatele.OrderBy(user => user.LastName).ToListAsync();
        users.Select(user => (user.LastName, user.Role, user.LegacyID)).Should().Equal(
            ("B-anonym", UzivatelRole.Lekar, 7),
            ("K-anonym", UzivatelRole.Fyzik, 7));
    }

    [Test]
    public async Task MigrateAsync_SeriesStaffReferences_PointToTheMigratedUsersOfTheRightRole()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPhysicist(7, "K-anonym", "Pavel")
            .WithPhysicist(21, "H-anonym", "Beata")
            .WithDoctor(7, "B-anonym", "Lukáš")
            .WithPatient(1)
            .WithSeries(1, patientId: 1, downloadedById: 7, contouredById: 7, plannedById: 21)
            .Build();

        await MigrateAsync(dataset);

        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie
            .Include(serie => serie.StazeniUzivatel)
            .Include(serie => serie.KonturaceUzivatel)
            .Include(serie => serie.PlanovaniUzivatel)
            .SingleAsync();
        series.StazeniUzivatel!.FullName.Should().Be("K-anonym Pavel");
        series.KonturaceUzivatel!.FullName.Should().Be("B-anonym Lukáš");
        series.PlanovaniUzivatel!.FullName.Should().Be("H-anonym Beata");
    }

    [Test]
    public async Task MigrateAsync_CourseReferences_PointToTheMigratedSeriesAndCodebooks()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithAccelerator(11, "LU2")
            .WithTechnique(3, "RA")
            .WithLocation(88, "pánev - prostata")
            .WithPatient(1)
            .WithSeries(1, patientId: 1, name: "C2")
            .WithCourse(46931, seriesId: 1, name: "C2.1", locationId: 88, techniqueId: 3, acceleratorId: 11, isPlanned: true)
            .Build();

        await MigrateAsync(dataset);

        await using AppDbContext db = _database.CreateContext();
        Kurz course = await db.Kurzy
            .Include(kurz => kurz.Serie)
            .Include(kurz => kurz.Lokalita)
            .Include(kurz => kurz.Technika)
            .Include(kurz => kurz.Urychlovac)
            .SingleAsync();
        course.Serie.Name.Should().Be("C2");
        course.Lokalita!.Name.Should().Be("pánev - prostata");
        course.Technika!.Name.Should().Be("RA");
        course.Urychlovac!.Name.Should().Be("LU2");
        course.Naplanovano.Should().BeTrue();
    }

    [Test]
    public async Task MigrateAsync_CreatedRecord_KeepsLegacyCreationTimeInUtcAndMigrationAsAuthor()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder().WithPatient(1).Build();

        await MigrateAsync(dataset);

        await using AppDbContext db = _database.CreateContext();
        Pacient patient = await db.Pacienti.SingleAsync();
        patient.VytvorenoKym.Should().Be(LegacyDatasetMigrator.AuditActor);
        patient.VytvorenoDatumCas.Should().Be(new DateTime(2026, 8, 31, 12, 0, 25), "14:00:25 in Prague summer time is 12:00:25 UTC");
        patient.ZmenenoKym.Should().BeNull();
    }

    [Test]
    public async Task MigrateAsync_StepWithAssigneeButNoLegacyTimestamp_IsStampedWithTheMigrationTime()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPhysicist(30)
            .WithPatient(1)
            .WithSeries(1, patientId: 1, downloadedById: 30)
            .Build();

        await MigrateAsync(dataset);

        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie.SingleAsync();
        series.StazeniUzivatelID.Should().NotBeNull();
        series.StazenoDatumCas.Should().Be(s_migrationTime.UtcDateTime);
    }

    [Test]
    public async Task MigrateAsync_StepWithLegacyTimestamp_KeepsItConvertedToUtc()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPhysicist(30)
            .WithPatient(1)
            .WithSeries(1, patientId: 1, downloadedById: 30, downloadedAtLocal: new DateTime(2026, 12, 1, 8, 15, 0))
            .Build();

        await MigrateAsync(dataset);

        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).StazenoDatumCas.Should().Be(new DateTime(2026, 12, 1, 7, 15, 0), "Prague winter time is UTC+1");
    }

    [Test]
    public async Task MigrateAsync_StepWithoutAssignee_HasNoTimestamp()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPatient(1)
            .WithSeries(1, patientId: 1, downloadedAtLocal: new DateTime(2026, 12, 1, 8, 15, 0))
            .Build();

        await MigrateAsync(dataset);

        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie.SingleAsync();
        series.StazeniUzivatelID.Should().BeNull();
        series.StazenoDatumCas.Should().BeNull();
    }

    [Test]
    public async Task MigrateAsync_SameDatasetTwice_SecondRunChangesNothing()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithAccelerator(3)
            .WithPhysicist(30)
            .WithDoctor(7)
            .WithPatient(1)
            .WithSeries(1, patientId: 1, downloadedById: 30, contouredById: 7)
            .WithCourse(10, seriesId: 1, acceleratorId: 3)
            .Build();
        await MigrateAsync(dataset);
        _clock.Setup(clock => clock.GetUtcNow()).Returns(s_migrationTime.AddDays(3));

        LegacyMigrationReport report = await MigrateAsync(dataset);

        report.Entities.Should().OnlyContain(summary => summary.Unchanged == summary.Read && summary.Created == 0 && summary.Updated == 0);
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.CountAsync()).Should().Be(1);
        (await db.Uzivatele.CountAsync()).Should().Be(2);
        (await db.Kurzy.CountAsync()).Should().Be(1);
        (await db.Serie.SingleAsync()).StazenoDatumCas.Should().Be(s_migrationTime.UtcDateTime, "the step keeps the timestamp of the first migration");
    }

    [Test]
    public async Task MigrateAsync_LegacyValueChangedSinceLastRun_UpdatesTheMigratedRecord()
    {
        await MigrateAsync(new LegacyDatasetBuilder()
            .WithPatient(1)
            .WithSeries(1, patientId: 1, treatmentStartDate: new DateOnly(2026, 9, 14))
            .Build());

        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder()
            .WithPatient(1)
            .WithSeries(1, patientId: 1, treatmentStartDate: new DateOnly(2026, 9, 21), ctSimulationDate: new DateOnly(2026, 9, 8))
            .Build());

        Summary(report, LegacyEntityType.Serie).Should().BeEquivalentTo(new { Created = 0, Updated = 1, Unchanged = 0, Skipped = 0 });
        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie.SingleAsync();
        series.ZahajeniDatum.Should().Be(new DateOnly(2026, 9, 21));
        series.CtSimDatum.Should().Be(new DateOnly(2026, 9, 8));
        series.ZmenenoKym.Should().Be(LegacyDatasetMigrator.AuditActor);
    }

    [Test]
    public async Task MigrateAsync_RecordEditedByUserSinceLastRun_IsKeptAndReported()
    {
        await MigrateAsync(new LegacyDatasetBuilder()
            .WithPatient(1)
            .WithSeries(1, patientId: 1, note: "původní poznámka")
            .Build());
        await using (AppDbContext edit = _database.CreateContext())
        {
            (await edit.Serie.SingleAsync()).Note = "upraveno v novém systému";
            await edit.SaveChangesAsync();
        }

        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder()
            .WithPatient(1)
            .WithSeries(1, patientId: 1, note: "změněno ve starém systému")
            .Build());

        Summary(report, LegacyEntityType.Serie).Should().BeEquivalentTo(new { Updated = 0, Skipped = 1 });
        report.Issues.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            Severity = LegacyIssueSeverity.Warning,
            Code = LegacyIssueCode.KeptExistingValues,
            Entity = "Serie",
            LegacyId = "1",
        });
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Note.Should().Be("upraveno v novém systému");
    }

    [Test]
    public async Task MigrateAsync_MigratedRecordChangedOnlyByAScriptOfTheApplication_IsStillUpdated()
    {
        await MigrateAsync(new LegacyDatasetBuilder().WithAccelerator(3, "LU1", "TrueBeam").Build());
        await StampExternalIdLikeTheSeedScriptAsync("TrueBeam_LU1");

        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder().WithAccelerator(3, "LU1", "TrueBeam STx").Build());

        Summary(report, LegacyEntityType.Urychlovac).Should().BeEquivalentTo(new { Created = 0, Updated = 1, Unchanged = 0, Skipped = 0 });
        report.Issues.Should().BeEmpty();
        await using AppDbContext db = _database.CreateContext();
        Urychlovac accelerator = await db.Urychlovace.SingleAsync();
        accelerator.Note.Should().Be("TrueBeam STx");
        accelerator.ExternalID.Should().Be("TrueBeam_LU1", "the migration does not own the identifier of the external system");
        accelerator.ZmenenoKym.Should().Be(LegacyDatasetMigrator.AuditActor);
    }

    [Test]
    public async Task MigrateAsync_MigratedRecordChangedByAScriptButUnchangedInTheLegacySystem_StaysAsItIs()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder().WithAccelerator(3, "LU1", "TrueBeam").Build();
        await MigrateAsync(dataset);
        await StampExternalIdLikeTheSeedScriptAsync("TrueBeam_LU1");

        LegacyMigrationReport report = await MigrateAsync(dataset);

        Summary(report, LegacyEntityType.Urychlovac).Should().BeEquivalentTo(new { Created = 0, Updated = 0, Unchanged = 1, Skipped = 0 });
        await using AppDbContext db = _database.CreateContext();
        (await db.Urychlovace.SingleAsync()).Should().BeEquivalentTo(new { ExternalID = "TrueBeam_LU1", ZmenenoKym = ScriptActor });
    }

    [Test]
    public async Task MigrateAsync_RecordCreatedByAScriptOfTheApplication_IsKeptAndReported()
    {
        _database.SignIn(ScriptActor);
        Urychlovac seeded = TestData.Accelerator("LU1", note: null, externalId: "TrueBeam_LU1");
        await _database.SeedAsync(seeded);

        LegacyMigrationReport report = await MigrateAsync(
            new LegacyDatasetBuilder().WithAccelerator(seeded.UrychlovacID, "LU1", "TrueBeam").Build());

        Summary(report, LegacyEntityType.Urychlovac).Should().BeEquivalentTo(new { Created = 0, Updated = 0, Skipped = 1 });
        report.Issues.Should().ContainSingle().Which.Code.Should().Be(LegacyIssueCode.KeptExistingValues);
        await using AppDbContext db = _database.CreateContext();
        (await db.Urychlovace.SingleAsync()).Note.Should().BeNull();
    }

    [Test]
    public async Task MigrateAsync_PatientWithInvalidBirthNumber_IsRejectedTogetherWithSeriesAndCourses()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPatient(38504, birthNumber: "333333", lastName: "t", firstName: "t")
            .WithSeries(38504, patientId: 38504)
            .WithCourse(47060, seriesId: 38504)
            .Build();

        LegacyMigrationReport report = await MigrateAsync(dataset);

        report.Issues.Select(issue => (issue.Entity, issue.Code)).Should().Equal(
            ("Pacient", LegacyIssueCode.InvalidBirthNumber),
            ("Serie", LegacyIssueCode.OrphanedRecord),
            ("Kurz", LegacyIssueCode.OrphanedRecord));
        report.Issues.Should().OnlyContain(issue => issue.Severity == LegacyIssueSeverity.Error);
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.AnyAsync()).Should().BeFalse();
        (await db.Serie.AnyAsync()).Should().BeFalse();
        (await db.Kurzy.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task MigrateAsync_BirthNumberWithSlash_IsStoredAsTenDigits()
    {
        await MigrateAsync(new LegacyDatasetBuilder().WithPatient(1, birthNumber: "130111/2203").Build());

        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.SingleAsync()).RodneCislo.Should().Be("1301112203");
    }

    [Test]
    public async Task MigrateAsync_PatientAlreadyRegisteredHere_IsLinkedInsteadOfDuplicated()
    {
        await using (AppDbContext seed = _database.CreateContext())
        {
            seed.Pacienti.Add(new Pacient { RodneCislo = "1301112203", LastName = "Kowalski", FirstName = "Zdeněk" });
            await seed.SaveChangesAsync();
        }

        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder()
            .WithPatient(38382, birthNumber: "1301112203")
            .WithSeries(38382, patientId: 38382)
            .Build());

        Summary(report, LegacyEntityType.Pacient).Should().BeEquivalentTo(new { Created = 0, Unchanged = 1 });
        await using AppDbContext db = _database.CreateContext();
        Pacient patient = await db.Pacienti.Include(pacient => pacient.Serie).SingleAsync();
        patient.LegacyID.Should().Be(38382);
        patient.VytvorenoKym.Should().Be(TestUsers.Operator);
        patient.Serie.Should().ContainSingle();
    }

    [Test]
    public async Task MigrateAsync_PatientRegisteredHereUnderAnotherName_KeepsTheNameUsedHere()
    {
        await using (AppDbContext seed = _database.CreateContext())
        {
            seed.Pacienti.Add(new Pacient { RodneCislo = "1301112203", LastName = "Kowalská", FirstName = "Zdeňka" });
            await seed.SaveChangesAsync();
        }

        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder().WithPatient(38382, birthNumber: "1301112203").Build());

        report.Issues.Should().ContainSingle().Which.Code.Should().Be(LegacyIssueCode.KeptExistingValues);
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.SingleAsync()).LastName.Should().Be("Kowalská");
    }

    [Test]
    public async Task MigrateAsync_SeriesAlreadyCreatedHereForSamePatientAndName_IsLinkedInsteadOfDuplicated()
    {
        await using (AppDbContext seed = _database.CreateContext())
        {
            var patient = new Pacient { RodneCislo = "1301112203", LastName = "Kowalski", FirstName = "Zdeněk" };
            seed.Serie.Add(new Serie { Pacient = patient, Name = "C2" });
            await seed.SaveChangesAsync();
        }

        await MigrateAsync(new LegacyDatasetBuilder()
            .WithPatient(38382, birthNumber: "1301112203")
            .WithSeries(38382, patientId: 38382, name: "C2")
            .WithSeries(38390, patientId: 38382, name: "C3")
            .Build());

        await using AppDbContext db = _database.CreateContext();
        List<Serie> series = await db.Serie.OrderBy(serie => serie.Name).ToListAsync();
        series.Select(serie => (serie.Name, serie.LegacyID)).Should().Equal(("C2", 38382), ("C3", 38390));
    }

    [Test]
    public async Task MigrateAsync_SeriesPointingToUnknownStaff_LeavesTheStepEmptyAndWarns()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPatient(1)
            .WithSeries(1, patientId: 1, plannedById: 25)
            .Build();

        LegacyMigrationReport report = await MigrateAsync(dataset);

        report.Issues.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            Severity = LegacyIssueSeverity.Warning,
            Code = LegacyIssueCode.MissingReference,
            Entity = "Serie",
            LegacyId = "1",
        });
        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie.SingleAsync();
        series.PlanovaniUzivatelID.Should().BeNull();
        series.PlanovaniDatumCas.Should().BeNull();
    }

    [Test]
    public async Task MigrateAsync_CourseOfMissingSeries_IsRejected()
    {
        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder().WithCourse(47008, seriesId: 38470).Build());

        report.Issues.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            Severity = LegacyIssueSeverity.Error,
            Code = LegacyIssueCode.OrphanedRecord,
            Entity = "Kurz",
            LegacyId = "47008",
        });
        Summary(report, LegacyEntityType.Kurz).Should().BeEquivalentTo(new { Read = 1, Created = 0, Skipped = 1 });
    }

    [Test]
    public async Task MigrateAsync_StaffMemberWithoutFirstName_IsMigratedBecauseLegacyPlansReferToIt()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithPhysicist(25, lastName: "Zrušeno", firstName: null)
            .WithPatient(1)
            .WithSeries(1, patientId: 1, plannedById: 25)
            .Build();

        LegacyMigrationReport report = await MigrateAsync(dataset);

        report.Issues.Should().BeEmpty();
        await using AppDbContext db = _database.CreateContext();
        Serie series = await db.Serie.Include(serie => serie.PlanovaniUzivatel).SingleAsync();
        series.PlanovaniUzivatel!.LastName.Should().Be("Zrušeno");
        series.PlanovaniUzivatel.FirstName.Should().BeEmpty();
    }

    [Test]
    public async Task MigrateAsync_CodebookItemWithoutName_IsRejected()
    {
        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder().WithAccelerator(3, name: " ").Build());

        report.Issues.Should().ContainSingle().Which.Code.Should().Be(LegacyIssueCode.MissingRequiredValue);
        await using AppDbContext db = _database.CreateContext();
        (await db.Urychlovace.AnyAsync()).Should().BeFalse();
    }

    [Test]
    public async Task MigrateAsync_NameLongerThanTheColumn_IsTruncatedWithWarning()
    {
        string longName = new('x', 150);

        LegacyMigrationReport report = await MigrateAsync(new LegacyDatasetBuilder().WithLocation(80, longName).Build());

        report.Issues.Should().ContainSingle().Which.Code.Should().Be(LegacyIssueCode.ValueTruncated);
        await using AppDbContext db = _database.CreateContext();
        (await db.Lokality.SingleAsync()).Name.Should().HaveLength(100);
    }

    [Test]
    public async Task MigrateAsync_LegacyIdentifierRepeated_UsesOnlyTheFirstRecord()
    {
        LegacyDataset dataset = new LegacyDatasetBuilder()
            .WithLocation(80, "hlava - mozek")
            .WithLocation(80, "krk")
            .Build();

        LegacyMigrationReport report = await MigrateAsync(dataset);

        report.Issues.Should().ContainSingle().Which.Code.Should().Be(LegacyIssueCode.DuplicateLegacyId);
        await using AppDbContext db = _database.CreateContext();
        (await db.Lokality.SingleAsync()).Name.Should().Be("hlava - mozek");
    }

    [Test]
    public async Task MigrateAsync_InactiveCodebookItem_StaysInactive()
    {
        await MigrateAsync(new LegacyDatasetBuilder().WithAccelerator(4, "LU2", "Varian Clinac 2100CD", isActive: false).Build());

        await using AppDbContext db = _database.CreateContext();
        Urychlovac accelerator = await db.Urychlovace.SingleAsync();
        accelerator.Aktivni.Should().BeFalse();
        accelerator.Note.Should().Be("Varian Clinac 2100CD");
    }

    [Test]
    public void Constructor_NullDependency_Throws()
    {
        using AppDbContext db = _database.CreateContext();
        IOptions<LegacyMigrationOptions> options = Options.Create(new LegacyMigrationOptions());

        Action withoutDb = () => _ = new LegacyDatasetMigrator(null!, _clock.Object, options);
        Action withoutClock = () => _ = new LegacyDatasetMigrator(db, null!, options);
        Action withoutOptions = () => _ = new LegacyDatasetMigrator(db, _clock.Object, null!);

        withoutDb.Should().Throw<ArgumentNullException>();
        withoutClock.Should().Throw<ArgumentNullException>();
        withoutOptions.Should().Throw<ArgumentNullException>();
    }

    private async Task<LegacyMigrationReport> MigrateAsync(LegacyDataset dataset)
    {
        await using AppDbContext db = _database.CreateContext();
        var migrator = new LegacyDatasetMigrator(db, _clock.Object, Options.Create(new LegacyMigrationOptions()));
        var report = new LegacyMigrationReport();

        await migrator.MigrateAsync(dataset, report);
        await db.SaveChangesAsync();

        return report;
    }

    /// <summary>
    /// Does what <c>seed.sql</c> does to a treatment machine after the migration: sets its identifier in
    /// the external system and stamps the change with the name the scripts use.
    /// </summary>
    private async Task StampExternalIdLikeTheSeedScriptAsync(string externalId)
    {
        _database.SignIn(ScriptActor);
        await using AppDbContext db = _database.CreateContext();
        (await db.Urychlovace.SingleAsync()).ExternalID = externalId;
        await db.SaveChangesAsync();
        _database.SignIn(TestUsers.Operator);
    }

    private static LegacyEntitySummary Summary(LegacyMigrationReport report, LegacyEntityType entity) =>
        report.Entities.Single(summary => summary.Entity == entity);
}
