using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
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
    private readonly CurrentRequest _currentRequest = new();

    public TestDatabase(string userName = TestUsers.Operator) => SignIn(userName);

    /// <summary>
    /// Gets or sets the HTTP request the contexts work in. The patient edit lock of the caller is read from
    /// it; without a request (the default) the contexts work like a background job.
    /// </summary>
    public HttpContext? Request
    {
        get => _currentRequest.HttpContext;
        set => _currentRequest.HttpContext = value;
    }

    /// <summary>Gets the accessor of <see cref="Request"/>, for services that read the request themselves.</summary>
    public IHttpContextAccessor RequestAccessor => _currentRequest;

    public void SignIn(string userName) => _currentUser.Setup(user => user.UserName).Returns(userName);

    public AppDbContext CreateContext()
    {
        // The in-memory database has no transactions; a save that checks the patient edit locks opens one.
        DbContextOptions<AppDbContext> options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(_name)
            .ConfigureWarnings(warnings => warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .AddInterceptors(new AuditInterceptor(_currentUser.Object))
            .Options;

        return new AppDbContext(options, _currentRequest);
    }

    private sealed class CurrentRequest : IHttpContextAccessor
    {
        public HttpContext? HttpContext { get; set; }
    }
}

internal static class TestUsers
{
    public const string Operator = "operator";
    public const string Physicist = "fyzik1";
}
