using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Infrastructure.Services;

namespace RT_CareFlow.Infrastructure.Tests.Services;

[TestFixture]
public class CurrentUserServiceTests
{
    private const string ShortNameClaim = "name";
    private const string SystemUserName = "SYSTEM";

    private Mock<IHttpContextAccessor> _httpContextAccessor = null!;

    [SetUp]
    public void SetUp() => _httpContextAccessor = new Mock<IHttpContextAccessor>();

    [Test]
    public void UserName_RequestWithNameClaim_ReturnsThatName()
    {
        SignIn(new Claim(ClaimTypes.Name, "fyzik1"));
        var service = new CurrentUserService(_httpContextAccessor.Object);

        string userName = service.UserName;

        userName.Should().Be("fyzik1");
    }

    [Test]
    public void UserName_RequestWithOnlyShortNameClaim_ReturnsThatName()
    {
        SignIn(new Claim(ShortNameClaim, "Fiala Petr"), new Claim(ClaimTypes.NameIdentifier, "30"));
        var service = new CurrentUserService(_httpContextAccessor.Object);

        string userName = service.UserName;

        userName.Should().Be("Fiala Petr");
    }

    [Test]
    public void UserName_RequestWithOnlyUserIdentifier_ReturnsTheIdentifier()
    {
        SignIn(new Claim(ClaimTypes.NameIdentifier, "30"));
        var service = new CurrentUserService(_httpContextAccessor.Object);

        string userName = service.UserName;

        userName.Should().Be("30");
    }

    [Test]
    public void UserName_RequestWithEveryKindOfClaim_PrefersTheNameClaim()
    {
        SignIn(new Claim(ClaimTypes.NameIdentifier, "30"), new Claim(ShortNameClaim, "Fiala Petr"), new Claim(ClaimTypes.Name, "fyzik1"));
        var service = new CurrentUserService(_httpContextAccessor.Object);

        string userName = service.UserName;

        userName.Should().Be("fyzik1");
    }

    [Test]
    public void UserName_AnonymousRequest_ReturnsTheSystemName()
    {
        _httpContextAccessor.Setup(accessor => accessor.HttpContext).Returns(new DefaultHttpContext());
        var service = new CurrentUserService(_httpContextAccessor.Object);

        string userName = service.UserName;

        userName.Should().Be(SystemUserName);
    }

    [Test]
    public void UserName_OutsideOfRequest_ReturnsTheSystemName()
    {
        _httpContextAccessor.Setup(accessor => accessor.HttpContext).Returns((HttpContext?)null);
        var service = new CurrentUserService(_httpContextAccessor.Object);

        string userName = service.UserName;

        userName.Should().Be(SystemUserName);
    }

    [Test]
    public void Constructor_NoHttpContextAccessor_Throws()
    {
        Action create = () => _ = new CurrentUserService(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private void SignIn(params Claim[] claims)
    {
        var context = new DefaultHttpContext { User = new ClaimsPrincipal(new ClaimsIdentity(claims, authenticationType: "Bearer")) };
        _httpContextAccessor.Setup(accessor => accessor.HttpContext).Returns(context);
    }
}
