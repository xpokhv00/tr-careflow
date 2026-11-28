using Microsoft.EntityFrameworkCore;
using RT_CareFlow.Domain.Interfaces;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Tests.TestSupport;

/// <summary>
/// An isolated in-memory database with the real model and audit interceptor.
/// Contexts created from one instance share the same data, like separate requests would.
/// </summary>
internal sealed class TestDatabase
{
    private readonly string _name = Guid.NewGuid().ToString("N");
    private readonly Mock<ICurrentUserService> _currentUser = new();

    public TestDatabase(string userName = TestUsers.Operator) => SignIn(userName);

    public void SignIn(string userName) => _currentUser.Setup(user => user.UserName).Returns(userName);

    public AppDbContext CreateContext()
    {
        DbContextOptions<AppDbContext> options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(_name)
            .AddInterceptors(new AuditInterceptor(_currentUser.Object))
            .Options;

        return new AppDbContext(options);
    }
}

internal static class TestUsers
{
    public const string Operator = "operator";
    public const string Physicist = "fyzik1";
}
