using System.Text;
using System.Text.Json;
using FluentValidation.Results;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using RT_CareFlow.Api.Middleware;
using RT_CareFlow.Application.Common.Exceptions;
using ValidationException = RT_CareFlow.Application.Common.Exceptions.ValidationException;

namespace RT_CareFlow.Api.Tests.Middleware;

[TestFixture]
public class GlobalExceptionMiddlewareTests
{
    private const string JsonContentType = "application/json";

    private Mock<ILogger<GlobalExceptionMiddleware>> _logger = null!;

    [SetUp]
    public void SetUp() => _logger = new Mock<ILogger<GlobalExceptionMiddleware>>();

    [Test]
    public async Task InvokeAsync_PipelineSucceeds_LeavesTheResponseAsThePipelineMadeIt()
    {
        DefaultHttpContext context = Request();

        await InvokeAsync(context, next: httpContext =>
        {
            httpContext.Response.StatusCode = StatusCodes.Status204NoContent;
            return Task.CompletedTask;
        });

        context.Response.StatusCode.Should().Be(StatusCodes.Status204NoContent);
        context.Response.Body.Length.Should().Be(0);
        VerifyErrorsLogged(Times.Never());
    }

    [Test]
    public async Task InvokeAsync_ValidationFails_RespondsBadRequestWithTheMessagesOfEveryField()
    {
        var validationFailed = new ValidationException(
        [
            new ValidationFailure("RodneCislo", "Rodné číslo musí mít 10 číslic."),
            new ValidationFailure("LastName", "'Last Name' must not be empty."),
            new ValidationFailure("LastName", "Příjmení obsahuje nepovolené znaky"),
        ]);
        DefaultHttpContext context = Request();

        await InvokeAsync(context, next: _ => throw validationFailed);

        context.Response.StatusCode.Should().Be(StatusCodes.Status400BadRequest);
        context.Response.ContentType.Should().Be(JsonContentType);
        using JsonDocument body = BodyOf(context);
        body.RootElement.GetProperty("type").GetString().Should().Be("ValidationError");
        JsonElement errors = body.RootElement.GetProperty("errors");
        MessagesOf(errors, "RodneCislo").Should().Equal("Rodné číslo musí mít 10 číslic.");
        MessagesOf(errors, "LastName").Should().Equal("'Last Name' must not be empty.", "Příjmení obsahuje nepovolené znaky");
    }

    [Test]
    public async Task InvokeAsync_ValidationFails_IsNotLoggedAsError()
    {
        var validationFailed = new ValidationException([new ValidationFailure("Name", "'Name' must not be empty.")]);

        await InvokeAsync(Request(), next: _ => throw validationFailed);

        VerifyErrorsLogged(Times.Never());
    }

    [Test]
    public async Task InvokeAsync_EntityNotFound_RespondsNotFoundWithTheMessage()
    {
        DefaultHttpContext context = Request();

        await InvokeAsync(context, next: _ => throw new KeyNotFoundException("Serie 9999 not found"));

        context.Response.StatusCode.Should().Be(StatusCodes.Status404NotFound);
        context.Response.ContentType.Should().Be(JsonContentType);
        using JsonDocument body = BodyOf(context);
        body.RootElement.GetProperty("error").GetString().Should().Be("Serie 9999 not found");
        VerifyErrorsLogged(Times.Never());
    }

    [Test]
    public async Task InvokeAsync_ActionNotAllowedForTheUser_RespondsForbiddenWithTheMessage()
    {
        DefaultHttpContext context = Request();

        await InvokeAsync(context, next: _ => throw new ForbiddenException("Zakreslení může měnit pouze lékař."));

        context.Response.StatusCode.Should().Be(StatusCodes.Status403Forbidden);
        context.Response.ContentType.Should().Be(JsonContentType);
        using JsonDocument body = BodyOf(context);
        body.RootElement.EnumerateObject().Select(member => member.Name).Should().Equal("error");
        body.RootElement.GetProperty("error").GetString().Should().Be("Zakreslení může měnit pouze lékař.");
        VerifyErrorsLogged(Times.Never());
    }

    [Test]
    public async Task InvokeAsync_PatientLockedBySomebodyElse_RespondsLockedWithTheMessageAndTheHolder()
    {
        DefaultHttpContext context = Request();

        await InvokeAsync(context, next: _ => throw new PatientLockedException("Dvořáková Eva"));

        context.Response.StatusCode.Should().Be(StatusCodes.Status423Locked);
        context.Response.ContentType.Should().Be(JsonContentType);
        using JsonDocument body = BodyOf(context);
        body.RootElement.EnumerateObject().Select(member => member.Name).Should().BeEquivalentTo("error", "holder");
        body.RootElement.GetProperty("error").GetString().Should().Be("Pacienta právě upravuje Dvořáková Eva.");
        body.RootElement.GetProperty("holder").GetString().Should().Be("Dvořáková Eva");
        VerifyErrorsLogged(Times.Never());
    }

    [Test]
    public async Task InvokeAsync_EditLockOfTheCallerExpired_RespondsLockedWithoutAHolder()
    {
        DefaultHttpContext context = Request();

        await InvokeAsync(context, next: _ => throw new PatientLockedException());

        context.Response.StatusCode.Should().Be(StatusCodes.Status423Locked);
        using JsonDocument body = BodyOf(context);
        body.RootElement.EnumerateObject().Select(member => member.Name).Should().Equal("error");
        body.RootElement.GetProperty("error").GetString().Should().Be("Platnost zámku vypršela. Otevřete úpravy znovu.");
    }

    [Test]
    public async Task InvokeAsync_UnexpectedError_RespondsInternalServerErrorWithoutRevealingTheCause()
    {
        const string InternalDetail = "Cannot open database \"RTCareFlow\" requested by the login";
        DefaultHttpContext context = Request();

        await InvokeAsync(context, next: _ => throw new InvalidOperationException(InternalDetail));

        context.Response.StatusCode.Should().Be(StatusCodes.Status500InternalServerError);
        context.Response.ContentType.Should().Be(JsonContentType);
        string responseText = TextOf(context);
        responseText.Should().NotContain("RTCareFlow");
        using JsonDocument body = JsonDocument.Parse(responseText);
        body.RootElement.GetProperty("error").GetString().Should().Be("An unexpected error occurred.");
    }

    [Test]
    public async Task InvokeAsync_UnexpectedError_LogsTheExceptionOnce()
    {
        var failure = new InvalidOperationException("Cannot open database");

        await InvokeAsync(Request(), next: _ => throw failure);

        _logger.Verify(
            logger => logger.Log(
                LogLevel.Error,
                It.IsAny<EventId>(),
                It.IsAny<It.IsAnyType>(),
                failure,
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Once());
    }

    [Test]
    public void Constructor_NoNextStep_Throws()
    {
        Action create = () => _ = new GlobalExceptionMiddleware(null!, _logger.Object);

        create.Should().Throw<ArgumentNullException>();
    }

    [Test]
    public void Constructor_NoLogger_Throws()
    {
        Action create = () => _ = new GlobalExceptionMiddleware(_ => Task.CompletedTask, null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private Task InvokeAsync(HttpContext context, RequestDelegate next) =>
        new GlobalExceptionMiddleware(next, _logger.Object).InvokeAsync(context);

    private void VerifyErrorsLogged(Times times) =>
        _logger.Verify(
            logger => logger.Log(
                LogLevel.Error,
                It.IsAny<EventId>(),
                It.IsAny<It.IsAnyType>(),
                It.IsAny<Exception?>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            times);

    private static DefaultHttpContext Request()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        return context;
    }

    private static string TextOf(HttpContext context) =>
        Encoding.UTF8.GetString(((MemoryStream)context.Response.Body).ToArray());

    private static JsonDocument BodyOf(HttpContext context) => JsonDocument.Parse(TextOf(context));

    private static IEnumerable<string?> MessagesOf(JsonElement errors, string field) =>
        errors.GetProperty(field).EnumerateArray().Select(message => message.GetString()).ToList();
}
