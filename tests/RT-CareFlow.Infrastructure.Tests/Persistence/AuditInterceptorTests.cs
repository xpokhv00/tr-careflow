using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Persistence;

[TestFixture]
public class AuditInterceptorTests
{
    private TestDatabase _database = null!;

    [SetUp]
    public void SetUp() => _database = new TestDatabase(TestUsers.Operator);

    [Test]
    public async Task SaveChanges_NewEntity_IsStampedWithCurrentUserAndTime()
    {
        DateTime before = DateTime.UtcNow;
        await using AppDbContext db = _database.CreateContext();
        var patient = new Pacient { RodneCislo = "1301112203", LastName = "Kowalski", FirstName = "Zdeněk" };
        db.Pacienti.Add(patient);

        await db.SaveChangesAsync();

        patient.VytvorenoKym.Should().Be(TestUsers.Operator);
        patient.VytvorenoDatumCas.Should().BeOnOrAfter(before).And.BeOnOrBefore(DateTime.UtcNow);
        patient.ZmenenoKym.Should().BeNull();
    }

    [Test]
    public async Task SaveChanges_NewEntityWithCreationStampSetByCaller_KeepsThatStamp()
    {
        var originalCreation = new DateTime(2013, 3, 15, 6, 50, 0);
        await using AppDbContext db = _database.CreateContext();
        var patient = new Pacient { RodneCislo = "1301112203", LastName = "Kowalski", FirstName = "Zdeněk" };
        patient.SetCreated("LEGACY", originalCreation);
        db.Pacienti.Add(patient);

        await db.SaveChangesAsync();

        patient.VytvorenoKym.Should().Be("LEGACY");
        patient.VytvorenoDatumCas.Should().Be(originalCreation);
    }

    [Test]
    public async Task SaveChanges_ModifiedEntity_IsStampedWithCurrentUser()
    {
        await SeedPatientAsync();
        _database.SignIn(TestUsers.Physicist);
        await using AppDbContext db = _database.CreateContext();
        Pacient patient = await db.Pacienti.SingleAsync();
        patient.LastName = "Kowalská";

        await db.SaveChangesAsync();

        patient.ZmenenoKym.Should().Be(TestUsers.Physicist);
        patient.ZmenenoDatumCas.Should().NotBeNull();
        patient.VytvorenoKym.Should().Be(TestUsers.Operator);
    }

    [Test]
    public async Task SaveChanges_ModifiedEntityWithModificationStampSetByCaller_KeepsThatStamp()
    {
        await SeedPatientAsync();
        await using AppDbContext db = _database.CreateContext();
        Pacient patient = await db.Pacienti.SingleAsync();
        patient.LastName = "Kowalská";
        patient.SetModified("LEGACY");

        await db.SaveChangesAsync();

        patient.ZmenenoKym.Should().Be("LEGACY");
    }

    [Test]
    public async Task SaveChanges_UntouchedEntity_IsNotStampedAsModified()
    {
        await SeedPatientAsync();
        await using AppDbContext db = _database.CreateContext();
        Pacient patient = await db.Pacienti.SingleAsync();

        await db.SaveChangesAsync();

        patient.ZmenenoKym.Should().BeNull();
    }

    private async Task SeedPatientAsync()
    {
        await using AppDbContext db = _database.CreateContext();
        db.Pacienti.Add(new Pacient { RodneCislo = "1301112203", LastName = "Kowalski", FirstName = "Zdeněk" });
        await db.SaveChangesAsync();
    }
}
