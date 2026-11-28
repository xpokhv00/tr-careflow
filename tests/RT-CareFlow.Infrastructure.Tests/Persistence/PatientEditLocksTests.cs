using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Persistence;

/// <summary>
/// The part of the patient edit locks that works on any database: the check made by every save, and the
/// refusals of <see cref="PatientEditLocks.RenewAsync"/>. Storing and releasing a lock use SQL Server
/// statements and have to be checked against a real database.
/// </summary>
[TestFixture]
public class PatientEditLocksTests
{
    private const string DoctorId = "7";
    private const string DoctorName = "Dvořáková Eva";
    private const string PhysicistId = "30";
    private const string PhysicistName = "Fiala Petr";
    private const string ExpiredMessage = "Platnost zámku vypršela. Otevřete úpravy znovu.";
    private const string HeldByDoctorMessage = "Pacienta právě upravuje Dvořáková Eva.";

    private static readonly Guid s_doctorToken = Guid.Parse("7c9e6679-7425-40de-944b-e07fc1f90ae7");
    private static readonly Guid s_otherToken = Guid.Parse("0f8fad5b-d9cb-469f-a165-70867728950e");

    private TestDatabase _database = null!;
    private Pacient _patient = null!;
    private Serie _series = null!;
    private Kurz _course = null!;

    [SetUp]
    public async Task SetUp()
    {
        _database = new TestDatabase();
        _patient = TestData.Patient();
        _series = TestData.Series(_patient, "C1");
        _course = TestData.Course(_series, "C1.1");
        await _database.SeedAsync(_course);
    }

    [Test]
    public async Task SaveChangesAsync_PatientNotLocked_SavesTheChangeOfARequestWithoutToken()
    {
        _database.Request = RequestOf(PhysicistId, PhysicistName);

        await RenameSeriesAsync("C1b");

        (await StoredSeriesNameAsync()).Should().Be("C1b");
    }

    [Test]
    public async Task SaveChangesAsync_PatientNotLocked_SavesTheChangeOfABackgroundJob()
    {
        await RenameSeriesAsync("C1b");

        (await StoredSeriesNameAsync()).Should().Be("C1b");
    }

    [Test]
    public async Task SaveChangesAsync_PatientLockedByTheCaller_SavesTheChangeSentWithTheToken()
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(DoctorId, DoctorName, s_doctorToken.ToString());

        await RenameSeriesAsync("C1b");

        (await StoredSeriesNameAsync()).Should().Be("C1b");
    }

    [Test]
    public async Task SaveChangesAsync_PatientLockedBySomebodyElse_RefusesTheChangeAndNamesTheHolder()
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(PhysicistId, PhysicistName);

        Func<Task> save = () => RenameSeriesAsync("C1b");

        (await save.Should().ThrowAsync<PatientLockedException>().WithMessage(HeldByDoctorMessage)).Which.Holder.Should().Be(DoctorName);
        (await StoredSeriesNameAsync()).Should().Be("C1");
    }

    [Test]
    public async Task SaveChangesAsync_PatientLockedBySomebodyElse_RefusesTheChangeOfABackgroundJob()
    {
        await SeedLockOfTheDoctorAsync();

        Func<Task> save = () => RenameSeriesAsync("C1b");

        await save.Should().ThrowAsync<PatientLockedException>().WithMessage(HeldByDoctorMessage);
        (await StoredSeriesNameAsync()).Should().Be("C1");
    }

    [Test]
    public async Task SaveChangesAsync_TokenOfTheLockSentByAnotherUser_RefusesTheChange()
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(PhysicistId, PhysicistName, s_doctorToken.ToString());

        Func<Task> save = () => RenameSeriesAsync("C1b");

        await save.Should().ThrowAsync<PatientLockedException>().WithMessage(HeldByDoctorMessage);
    }

    [TestCase("0f8fad5b-d9cb-469f-a165-70867728950e", Description = "the token of another lock")]
    [TestCase("not-a-token")]
    [TestCase("")]
    public async Task SaveChangesAsync_HolderSendsAnotherTokenThanTheOneOfTheLock_RefusesTheChange(string token)
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(DoctorId, DoctorName, token);

        Func<Task> save = () => RenameSeriesAsync("C1b");

        await save.Should().ThrowAsync<PatientLockedException>().WithMessage(HeldByDoctorMessage);
    }

    [Test]
    public async Task SaveChangesAsync_HolderSendsNoToken_RefusesTheChange()
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(DoctorId, DoctorName);

        Func<Task> save = () => RenameSeriesAsync("C1b");

        await save.Should().ThrowAsync<PatientLockedException>().WithMessage(HeldByDoctorMessage);
    }

    [Test]
    public async Task SaveChangesAsync_LockExpiredAndRequestWithoutToken_SavesTheChange()
    {
        await SeedLockOfTheDoctorAsync(expiresAt: DateTime.UtcNow.AddSeconds(-1));
        _database.Request = RequestOf(PhysicistId, PhysicistName);

        await RenameSeriesAsync("C1b");

        (await StoredSeriesNameAsync()).Should().Be("C1b");
    }

    [Test]
    public async Task SaveChangesAsync_LockExpiredAndItsHolderStillSendsTheToken_RefusesTheChangeAsExpired()
    {
        await SeedLockOfTheDoctorAsync(expiresAt: DateTime.UtcNow.AddSeconds(-1));
        _database.Request = RequestOf(DoctorId, DoctorName, s_doctorToken.ToString());

        Func<Task> save = () => RenameSeriesAsync("C1b");

        (await save.Should().ThrowAsync<PatientLockedException>().WithMessage(ExpiredMessage)).Which.Holder.Should().BeNull();
        (await StoredSeriesNameAsync()).Should().Be("C1");
    }

    [Test]
    public async Task SaveChangesAsync_TokenSentForAPatientThatWasNeverLocked_RefusesTheChangeAsExpired()
    {
        _database.Request = RequestOf(DoctorId, DoctorName, s_doctorToken.ToString());

        Func<Task> save = () => RenameSeriesAsync("C1b");

        await save.Should().ThrowAsync<PatientLockedException>().WithMessage(ExpiredMessage);
    }

    [Test]
    public async Task SaveChangesAsync_PatientLockedBySomebodyElse_RefusesAChangeOfThePatient()
    {
        await SeedLockOfTheDoctorAsync();
        await using AppDbContext db = _database.CreateContext();
        (await db.Pacienti.SingleAsync()).LastName = "Nováková";

        Func<Task> save = () => db.SaveChangesAsync();

        await save.Should().ThrowAsync<PatientLockedException>();
    }

    [Test]
    public async Task SaveChangesAsync_PatientLockedBySomebodyElse_RefusesANewSeriesOfThePatient()
    {
        await SeedLockOfTheDoctorAsync();
        await using AppDbContext db = _database.CreateContext();
        db.Serie.Add(new Serie { PacientID = _patient.PacientID, Name = "C2" });

        Func<Task> save = () => db.SaveChangesAsync();

        await save.Should().ThrowAsync<PatientLockedException>();
        (await CountSeriesAsync()).Should().Be(1);
    }

    [Test]
    public async Task SaveChangesAsync_PatientLockedBySomebodyElse_RefusesAChangeOfACourseOfThePatient()
    {
        await SeedLockOfTheDoctorAsync();
        await using AppDbContext db = _database.CreateContext();
        (await db.Kurzy.SingleAsync()).Naplanovano = true;

        Func<Task> save = () => db.SaveChangesAsync();

        await save.Should().ThrowAsync<PatientLockedException>();
    }

    [Test]
    public async Task SaveChangesAsync_PatientLockedBySomebodyElse_RefusesANewCourseOfThePatient()
    {
        await SeedLockOfTheDoctorAsync();
        await using AppDbContext db = _database.CreateContext();
        db.Kurzy.Add(new Kurz { SerieID = _series.SerieID, Name = "C1.2" });

        Func<Task> save = () => db.SaveChangesAsync();

        await save.Should().ThrowAsync<PatientLockedException>();
    }

    [Test]
    public async Task SaveChangesAsync_SeriesMovedToALockedPatient_RefusesTheChange()
    {
        Pacient lockedPatient = TestData.Patient(TestData.OtherBirthNumber, "Svoboda", "Karel");
        await _database.SeedAsync(lockedPatient);
        await SeedLockOfTheDoctorAsync(lockedPatient.PacientID);
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).PacientID = lockedPatient.PacientID;

        Func<Task> save = () => db.SaveChangesAsync();

        await save.Should().ThrowAsync<PatientLockedException>();
    }

    [Test]
    public async Task SaveChangesAsync_SeriesMovedAwayFromALockedPatient_RefusesTheChange()
    {
        Pacient freePatient = TestData.Patient(TestData.OtherBirthNumber, "Svoboda", "Karel");
        await _database.SeedAsync(freePatient);
        await SeedLockOfTheDoctorAsync();
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).PacientID = freePatient.PacientID;

        Func<Task> save = () => db.SaveChangesAsync();

        await save.Should().ThrowAsync<PatientLockedException>();
    }

    [Test]
    public async Task SaveChangesAsync_AnotherPatientLocked_DoesNotStandInTheWay()
    {
        Pacient lockedPatient = TestData.Patient(TestData.OtherBirthNumber, "Svoboda", "Karel");
        await _database.SeedAsync(lockedPatient);
        await SeedLockOfTheDoctorAsync(lockedPatient.PacientID);

        await RenameSeriesAsync("C1b");

        (await StoredSeriesNameAsync()).Should().Be("C1b");
    }

    [Test]
    public async Task SaveChangesAsync_NewPatientAndCodebookChange_AreNotSubjectToTheLocks()
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(PhysicistId, PhysicistName, s_otherToken.ToString());
        await using AppDbContext db = _database.CreateContext();
        db.Pacienti.Add(TestData.Patient(TestData.OtherBirthNumber, "Svoboda", "Karel"));
        db.Lokality.Add(TestData.Location());

        await db.SaveChangesAsync();

        (await db.Pacienti.CountAsync()).Should().Be(2);
    }

    [Test]
    public async Task RenewAsync_NobodySignedIn_IsForbidden()
    {
        _database.Request = new DefaultHttpContext();

        Func<Task> renew = () => RenewAsync(_patient.PacientID, s_doctorToken, acquire: true);

        await renew.Should().ThrowAsync<ForbiddenException>().WithMessage("Uživatel nemá platnou identitu.");
    }

    [Test]
    public async Task RenewAsync_UnknownPatient_ThrowsNotFound()
    {
        _database.Request = RequestOf(DoctorId, DoctorName);

        Func<Task> renew = () => RenewAsync(_patient.PacientID + 1000, s_doctorToken, acquire: true);

        await renew.Should().ThrowAsync<KeyNotFoundException>().WithMessage("Pacient nenalezen.");
    }

    [TestCase(true)]
    [TestCase(false)]
    public async Task RenewAsync_PatientLockedBySomebodyElse_IsRefusedAndNamesTheHolder(bool acquire)
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(PhysicistId, PhysicistName);

        Func<Task> renew = () => RenewAsync(_patient.PacientID, s_otherToken, acquire);

        (await renew.Should().ThrowAsync<PatientLockedException>()).Which.Holder.Should().Be(DoctorName);
    }

    [Test]
    public async Task RenewAsync_SameUserWithAnotherToken_IsRefusedBecauseTheOtherEditingHoldsTheLock()
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = RequestOf(DoctorId, DoctorName);

        Func<Task> renew = () => RenewAsync(_patient.PacientID, s_otherToken, acquire: true);

        (await renew.Should().ThrowAsync<PatientLockedException>()).Which.Holder.Should().Be(DoctorName);
    }

    [Test]
    public async Task RenewAsync_LockExpiredAndNotAskedToAcquire_IsRefusedAsExpired()
    {
        await SeedLockOfTheDoctorAsync(expiresAt: DateTime.UtcNow.AddSeconds(-1));
        _database.Request = RequestOf(DoctorId, DoctorName);

        Func<Task> renew = () => RenewAsync(_patient.PacientID, s_doctorToken, acquire: false);

        (await renew.Should().ThrowAsync<PatientLockedException>().WithMessage(ExpiredMessage)).Which.Holder.Should().BeNull();
    }

    [Test]
    public async Task RenewAsync_PatientNeverLockedAndNotAskedToAcquire_IsRefusedAsExpired()
    {
        _database.Request = RequestOf(DoctorId, DoctorName);

        Func<Task> renew = () => RenewAsync(_patient.PacientID, s_doctorToken, acquire: false);

        await renew.Should().ThrowAsync<PatientLockedException>().WithMessage(ExpiredMessage);
    }

    [Test]
    public async Task ReleaseAsync_NobodySignedIn_DoesNothing()
    {
        await SeedLockOfTheDoctorAsync();
        _database.Request = new DefaultHttpContext();
        await using AppDbContext db = _database.CreateContext();

        await new PatientEditLocks(db, _database.RequestAccessor).ReleaseAsync(_patient.PacientID, s_doctorToken, CancellationToken.None);

        (await db.PatientEditLeases.CountAsync()).Should().Be(1);
    }

    [Test]
    public void Constructor_NullDependency_Throws()
    {
        using AppDbContext db = _database.CreateContext();

        Action withoutDb = () => _ = new PatientEditLocks(null!, _database.RequestAccessor);
        Action withoutRequestAccessor = () => _ = new PatientEditLocks(db, null!);

        withoutDb.Should().Throw<ArgumentNullException>();
        withoutRequestAccessor.Should().Throw<ArgumentNullException>();
    }

    private static DefaultHttpContext RequestOf(string userId, string userName, string? editToken = null)
    {
        Claim[] claims = [new Claim(ClaimTypes.NameIdentifier, userId), new Claim("name", userName)];
        var request = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, authenticationType: "Bearer")) };
        if (editToken is not null)
        {
            request.Request.Headers[PatientEditLocks.TokenHeaderName] = editToken;
        }

        return request;
    }

    private async Task RenewAsync(int patientId, Guid token, bool acquire)
    {
        await using AppDbContext db = _database.CreateContext();
        await new PatientEditLocks(db, _database.RequestAccessor).RenewAsync(patientId, token, acquire, CancellationToken.None);
    }

    /// <summary>Stores the lock the way an earlier request of the doctor would have; by default it is still alive.</summary>
    private async Task SeedLockOfTheDoctorAsync(int? patientId = null, DateTime? expiresAt = null)
    {
        await using AppDbContext db = _database.CreateContext();
        db.PatientEditLeases.Add(new PatientEditLease
        {
            PatientId = patientId ?? _patient.PacientID,
            Token = s_doctorToken,
            UserId = DoctorId,
            Holder = DoctorName,
            ExpiresAt = expiresAt ?? DateTime.UtcNow.AddSeconds(90),
        });
        await db.SaveChangesAsync();
    }

    private async Task RenameSeriesAsync(string name)
    {
        await using AppDbContext db = _database.CreateContext();
        (await db.Serie.SingleAsync()).Name = name;
        await db.SaveChangesAsync();
    }

    private async Task<string> StoredSeriesNameAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        return (await db.Serie.SingleAsync()).Name;
    }

    private async Task<int> CountSeriesAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        return await db.Serie.CountAsync();
    }
}
