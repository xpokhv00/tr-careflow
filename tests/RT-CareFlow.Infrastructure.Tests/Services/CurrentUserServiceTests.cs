using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Domain.Enums;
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

    [TestCase(UzivatelRole.Fyzik)]
    [TestCase(UzivatelRole.Lekar)]
    public void IsInRole_SignedInUserWithThatRole_IsTrue(UzivatelRole role)
    {
        SignIn(new Claim(ClaimTypes.NameIdentifier, "30"), new Claim(ClaimTypes.Role, role.ToString()));
        var service = new CurrentUserService(_httpContextAccessor.Object);

        bool isInRole = service.IsInRole(role);

        isInRole.Should().BeTrue();
    }

    [TestCase(UzivatelRole.Fyzik, UzivatelRole.Lekar)]
    [TestCase(UzivatelRole.Lekar, UzivatelRole.Fyzik)]
    public void IsInRole_SignedInUserWithTheOtherRole_IsFalse(UzivatelRole roleOfTheUser, UzivatelRole askedRole)
    {
        SignIn(new Claim(ClaimTypes.NameIdentifier, "30"), new Claim(ClaimTypes.Role, roleOfTheUser.ToString()));
        var service = new CurrentUserService(_httpContextAccessor.Object);

        bool isInRole = service.IsInRole(askedRole);

        isInRole.Should().BeFalse();
    }

    [Test]
    public void IsInRole_SignedInUserWithoutRoleClaim_IsFalse()
    {
        SignIn(new Claim(ClaimTypes.NameIdentifier, "30"));
        var service = new CurrentUserService(_httpContextAccessor.Object);

        bool isInRole = service.IsInRole(UzivatelRole.Fyzik);

        isInRole.Should().BeFalse();
    }

    [Test]
    public void IsInRole_RoleClaimOfARequestThatIsNotAuthenticated_IsFalse()
    {
        var unauthenticated = new ClaimsIdentity([new Claim(ClaimTypes.Role, nameof(UzivatelRole.Fyzik))]);
        _httpContextAccessor.Setup(accessor => accessor.HttpContext).Returns(new DefaultHttpContext { User = new ClaimsPrincipal(unauthenticated) });
        var service = new CurrentUserService(_httpContextAccessor.Object);

        bool isInRole = service.IsInRole(UzivatelRole.Fyzik);

        isInRole.Should().BeFalse();
    }

    [Test]
    public void IsInRole_AnonymousRequest_IsFalse()
    {
        _httpContextAccessor.Setup(accessor => accessor.HttpContext).Returns(new DefaultHttpContext());
        var service = new CurrentUserService(_httpContextAccessor.Object);

        bool isInRole = service.IsInRole(UzivatelRole.Lekar);

        isInRole.Should().BeFalse();
    }

    [Test]
    public void IsInRole_OutsideOfRequest_IsFalse()
    {
        _httpContextAccessor.Setup(accessor => accessor.HttpContext).Returns((HttpContext?)null);
        var service = new CurrentUserService(_httpContextAccessor.Object);

        bool isInRole = service.IsInRole(UzivatelRole.Lekar);

        isInRole.Should().BeFalse();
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
