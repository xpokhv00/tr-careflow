using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Api.Controllers;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Api.Tests.Controllers;

[TestFixture]
public class PatientEditLockControllerTests
{
    private AppDbContext _db = null!;

    [SetUp]
    public void SetUp()
    {
        // The server name is never used: the tests below end before the locks reach for the database.
        DbContextOptions<AppDbContext> options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=unused;Database=unused")
            .Options;
        _db = new AppDbContext(options, Mock.Of<IHttpContextAccessor>());
    }

    [TearDown]
    public void TearDown() => _db.Dispose();

    [Test]
    public async Task Renew_EmptyToken_RespondsBadRequestWithoutTakingALock()
    {
        var controller = new PatientEditLockController(new PatientEditLocks(_db, Mock.Of<IHttpContextAccessor>()));

        IActionResult result = await controller.Renew(patientId: 512, Guid.Empty, acquire: true, CancellationToken.None);

        result.Should().BeOfType<BadRequestResult>();
    }

    [Test]
    public async Task Release_NobodySignedIn_RespondsNoContentWithoutReleasingAnything()
    {
        var controller = new PatientEditLockController(new PatientEditLocks(_db, Mock.Of<IHttpContextAccessor>()));

        IActionResult result = await controller.Release(patientId: 512, Guid.NewGuid(), CancellationToken.None);

        result.Should().BeOfType<NoContentResult>();
    }

    [Test]
    public void Constructor_NoLocks_Throws()
    {
        Action create = () => _ = new PatientEditLockController(null!);

        create.Should().Throw<ArgumentNullException>();
    }
}
