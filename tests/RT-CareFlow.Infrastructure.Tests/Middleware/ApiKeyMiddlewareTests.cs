using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Infrastructure.Middleware;
using RT_CareFlow.Infrastructure.Persistence;
using RT_CareFlow.Infrastructure.Tests.TestSupport;

namespace RT_CareFlow.Infrastructure.Tests.Middleware;

[TestFixture]
public class ApiKeyMiddlewareTests
{
    private const string ApiKeyHeader = "X-Api-Key";
    private const string RawKey = "aria-3f9c1d7e5b2a4c68";
    private const string PublicPath = "/public/v1/import/pacienti";

    private TestDatabase _database = null!;
    private bool _nextCalled;

    [SetUp]
    public void SetUp()
    {
        _database = new TestDatabase();
        _nextCalled = false;
    }

    [Test]
    public void HashKey_KnownText_ReturnsItsSha256AsLowerCaseHex()
    {
        string hash = ApiKeyMiddleware.HashKey("abc");

        hash.Should().Be("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    }

    [Test]
    public void HashKey_KeyWithNationalCharacters_HashesItsUtf8Bytes()
    {
        string hash = ApiKeyMiddleware.HashKey("klíč");

        hash.Should().Be(Convert.ToHexString(SHA256.HashData([0x6B, 0x6C, 0xC3, 0xAD, 0xC4, 0x8D])).ToLowerInvariant());
    }

    [Test]
    public void HashKey_DifferentKeys_ReturnDifferentHashesOfTheStoredLength()
    {
        string hash = ApiKeyMiddleware.HashKey(RawKey);
        string otherHash = ApiKeyMiddleware.HashKey(RawKey + "x");

        hash.Should().HaveLength(64).And.NotBe(otherHash);
    }

    [TestCase("/api/v1/serie")]
    [TestCase("/swagger/index.html")]
    [TestCase("/publications")]
    [TestCase("/")]
    public async Task InvokeAsync_PathOutsideThePublicApi_PassesWithoutAnyKey(string path)
    {
        HttpContext context = Request(path);

        await InvokeAsync(context);

        _nextCalled.Should().BeTrue();
        context.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
    }

    [TestCase("/public")]
    [TestCase("/public/v1/serie")]
    [TestCase("/PUBLIC/v1/serie")]
    public async Task InvokeAsync_PublicPathWithoutKey_IsRejectedAsUnauthorized(string path)
    {
        HttpContext context = Request(path);

        await InvokeAsync(context);

        _nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status401Unauthorized);
        ErrorOf(context).Should().Be("Missing X-Api-Key header");
    }

    [TestCase("")]
    [TestCase("   ")]
    public async Task InvokeAsync_PublicPathWithBlankKey_IsRejectedAsUnauthorized(string key)
    {
        await _database.SeedAsync(TestData.ApiKey(RawKey));
        HttpContext context = Request(PublicPath, key);

        await InvokeAsync(context);

        _nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status401Unauthorized);
        ErrorOf(context).Should().Be("Missing X-Api-Key header");
    }

    [Test]
    public async Task InvokeAsync_KeyThatIsNotRegistered_IsRejectedAsUnauthorized()
    {
        await _database.SeedAsync(TestData.ApiKey(RawKey));
        HttpContext context = Request(PublicPath, "aria-0000000000000000");

        await InvokeAsync(context);

        _nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status401Unauthorized);
        ErrorOf(context).Should().Be("Invalid API key");
    }

    [Test]
    public async Task InvokeAsync_HashOfTheKeySentInsteadOfTheKey_IsRejectedAsUnauthorized()
    {
        await _database.SeedAsync(TestData.ApiKey(RawKey));
        HttpContext context = Request(PublicPath, ApiKeyMiddleware.HashKey(RawKey));

        await InvokeAsync(context);

        _nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status401Unauthorized);
    }

    [Test]
    public async Task InvokeAsync_DeactivatedKey_IsRejectedAsUnauthorized()
    {
        await _database.SeedAsync(TestData.ApiKey(RawKey, isActive: false));
        HttpContext context = Request(PublicPath, RawKey);

        await InvokeAsync(context);

        _nextCalled.Should().BeFalse();
        context.Response.StatusCode.Should().Be(StatusCodes.Status401Unauthorized);
        ErrorOf(context).Should().Be("Invalid API key");
    }

    [Test]
    public async Task InvokeAsync_RegisteredActiveKey_PassesAndTellsWhichSystemIsCalling()
    {
        await _database.SeedAsync(TestData.ApiKey("eclipse-91ab77c2d4e05f13", "ECLIPSE"), TestData.ApiKey(RawKey, "ARIA"));
        HttpContext context = Request(PublicPath, RawKey);

        await InvokeAsync(context);

        _nextCalled.Should().BeTrue();
        context.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
        context.Items[ApiKeyMiddleware.ApiKeyNameItem].Should().Be("ARIA");
    }

    [Test]
    public void Constructor_NoNextStep_Throws()
    {
        Action create = () => _ = new ApiKeyMiddleware(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private async Task InvokeAsync(HttpContext context)
    {
        await using AppDbContext db = _database.CreateContext();
        var middleware = new ApiKeyMiddleware(_ =>
        {
            _nextCalled = true;
            return Task.CompletedTask;
        });

        await middleware.InvokeAsync(context, db);
    }

    private static DefaultHttpContext Request(string path, string? apiKey = null)
    {
        var context = new DefaultHttpContext();
        context.Request.Path = path;
        context.Response.Body = new MemoryStream();
        if (apiKey is not null)
        {
            context.Request.Headers[ApiKeyHeader] = apiKey;
        }

        return context;
    }

    private static string? ErrorOf(HttpContext context)
    {
        context.Response.Body.Position = 0;
        using JsonDocument body = JsonDocument.Parse(context.Response.Body);
        return body.RootElement.GetProperty("error").GetString();
    }
}
