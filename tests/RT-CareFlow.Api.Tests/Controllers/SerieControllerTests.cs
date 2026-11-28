using System.Security.Claims;
using System.Text.Json;
using MediatR;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Api.Controllers;
using RT_CareFlow.Api.Tests.TestSupport;
using RT_CareFlow.Application.Commands;

namespace RT_CareFlow.Api.Tests.Controllers;

[TestFixture]
public class SerieControllerTests
{
    private const string SeriesId = "38382";
    private const string PhysicistId = "30";
    private const string EditTokenHeader = "X-Patient-Edit-Token";
    private const string EditToken = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
    private const string NoPlanningTime = "{}";

    private Mock<ISender> _sender = null!;

    [SetUp]
    public void SetUp() => _sender = new Mock<ISender>();

    [TestCase("Stazeni", SerieWorkflowStage.Stazeni)]
    [TestCase("stazeni", SerieWorkflowStage.Stazeni)]
    [TestCase("zakresleni", SerieWorkflowStage.Zakresleni)]
    [TestCase("ZAHAJENI", SerieWorkflowStage.Zahajeni)]
    public async Task RecordStage_StageInAnyLetterCase_RecordsItForTheSignedInWorker(string stage, SerieWorkflowStage expected)
    {
        ControllerResponse response = await RecordStageAsync(stage, NoPlanningTime, PhysicistId, EditToken);

        response.StatusCode.Should().Be(StatusCodes.Status204NoContent);
        _sender.Verify(
            sender => sender.Send(new RecordSerieWorkflowStageCommand(38382, expected, 30, null), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Test]
    public async Task RecordStage_PlanningWithLocalTime_PassesTheTimeOnAsItWasTyped()
    {
        ControllerResponse response = await RecordStageAsync("planovani", """{ "plannedAt": "2026-11-30T14:00:00" }""", PhysicistId, EditToken);

        response.StatusCode.Should().Be(StatusCodes.Status204NoContent);
        var plannedAt = new DateTime(2026, 11, 30, 14, 0, 0, DateTimeKind.Unspecified);
        _sender.Verify(
            sender => sender.Send(
                It.Is<RecordSerieWorkflowStageCommand>(command =>
                    command == new RecordSerieWorkflowStageCommand(38382, SerieWorkflowStage.Planovani, 30, plannedAt)
                    && command.PlannedAt!.Value.Kind == DateTimeKind.Unspecified),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [TestCase(NoPlanningTime, Description = "no time")]
    [TestCase("""{ "plannedAt": null }""")]
    [TestCase("""{ "plannedAt": "2026-11-30T14:00:00Z" }""", Description = "a UTC time is not what the worker typed")]
    [TestCase("""{ "plannedAt": "2026-11-30T14:00:00+01:00" }""", Description = "a time with an offset is not what the worker typed")]
    public async Task RecordStage_PlanningWithoutLocalTime_RespondsBadRequestWithTheReason(string body)
    {
        ControllerResponse response = await RecordStageAsync("planovani", body, PhysicistId, EditToken);

        response.StatusCode.Should().Be(StatusCodes.Status400BadRequest);
        ErrorOf(response).Should().Be("Zadejte datum a čas plánování.");
        VerifyNothingRecorded();
    }

    [Test]
    public async Task RecordStage_NoEditTokenOfThePatient_RespondsLockedWithTheReason()
    {
        ControllerResponse response = await RecordStageAsync("stazeni", NoPlanningTime, PhysicistId, editToken: null);

        response.StatusCode.Should().Be(StatusCodes.Status423Locked);
        ErrorOf(response).Should().Be("Nejprve získejte zámek pacienta.");
        VerifyNothingRecorded();
    }

    [TestCase(null, Description = "no user identifier")]
    [TestCase("lekar1", Description = "an identifier that is not a number")]
    [TestCase("0")]
    [TestCase("-30")]
    public async Task RecordStage_RequestWithoutTheIdentifierOfAWorker_IsForbidden(string? userId)
    {
        ControllerResponse response = await RecordStageAsync("stazeni", NoPlanningTime, userId, EditToken);

        response.StatusCode.Should().Be(StatusCodes.Status403Forbidden);
        VerifyNothingRecorded();
    }

    [TestCase("7", Description = "a number that is no stage")]
    [TestCase("konturace", Description = "a name that is no stage")]
    public async Task RecordStage_UnknownStage_RespondsBadRequest(string stage)
    {
        ControllerResponse response = await RecordStageAsync(stage, NoPlanningTime, PhysicistId, EditToken);

        response.StatusCode.Should().Be(StatusCodes.Status400BadRequest);
        VerifyNothingRecorded();
    }

    private static string? ErrorOf(ControllerResponse response)
    {
        using JsonDocument body = JsonDocument.Parse(response.Body);
        return body.RootElement.GetProperty("error").GetString();
    }

    private Task<ControllerResponse> RecordStageAsync(string stage, string body, string? userId, string? editToken) =>
        ControllerAction.PostAsync<SerieController>(
            nameof(SerieController.RecordStage),
            new Dictionary<string, string> { ["id"] = SeriesId, ["stage"] = stage },
            body,
            _sender.Object,
            request =>
            {
                Claim[] claims = userId is null ? [] : [new Claim(ClaimTypes.NameIdentifier, userId)];
                request.User = new ClaimsPrincipal(new ClaimsIdentity(claims, authenticationType: "Bearer"));
                if (editToken is not null)
                {
                    request.Request.Headers[EditTokenHeader] = editToken;
                }
            });

    private void VerifyNothingRecorded() =>
        _sender.Verify(sender => sender.Send(It.IsAny<RecordSerieWorkflowStageCommand>(), It.IsAny<CancellationToken>()), Times.Never);
}
