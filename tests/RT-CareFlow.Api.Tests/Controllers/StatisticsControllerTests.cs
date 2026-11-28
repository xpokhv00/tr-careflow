using MediatR;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Api.Controllers;
using RT_CareFlow.Api.Tests.TestSupport;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Tests.Controllers;

[TestFixture]
public class StatisticsControllerTests
{
    private Mock<ISender> _sender = null!;

    [SetUp]
    public void SetUp()
    {
        _sender = new Mock<ISender>();
        _sender
            .Setup(sender => sender.Send(It.IsAny<GetPlanStatisticsQuery>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PlanStatisticsDto([], [], null));
    }

    [TestCase("?typ=fyzici", PlanStatisticsTyp.Fyzici)]
    [TestCase("?typ=Fyzici", PlanStatisticsTyp.Fyzici)]
    [TestCase("?typ=lekari", PlanStatisticsTyp.Lekari)]
    [TestCase("?typ=Lekari", PlanStatisticsTyp.Lekari)]
    [TestCase("?typ=LEKARI", PlanStatisticsTyp.Lekari)]
    public async Task GetPlany_TypInAnyLetterCase_AsksForThePlansOfThatProfession(string queryString, PlanStatisticsTyp expected)
    {
        int status = await GetPlanyAsync(queryString);

        status.Should().Be(StatusCodes.Status200OK);
        _sender.Verify(sender => sender.Send(new GetPlanStatisticsQuery(null, null, expected), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Test]
    public async Task GetPlany_NoTyp_AsksForThePlansOfPhysicists()
    {
        int status = await GetPlanyAsync(queryString: "");

        status.Should().Be(StatusCodes.Status200OK);
        _sender.Verify(
            sender => sender.Send(new GetPlanStatisticsQuery(null, null, PlanStatisticsTyp.Fyzici), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Test]
    public async Task GetPlany_TypWithPeriod_PassesThePeriodOn()
    {
        int status = await GetPlanyAsync("?od=2026-12-01&doDate=2026-12-10&typ=lekari");

        status.Should().Be(StatusCodes.Status200OK);
        var expected = new GetPlanStatisticsQuery(new DateOnly(2026, 12, 1), new DateOnly(2026, 12, 10), PlanStatisticsTyp.Lekari);
        _sender.Verify(sender => sender.Send(expected, It.IsAny<CancellationToken>()), Times.Once);
    }

    [TestCase("?typ=sestry")]
    [TestCase("?typ=")]
    [TestCase("?typ=7")]
    public async Task GetPlany_TypThatIsNotAProfession_RespondsBadRequestWithoutAsking(string queryString)
    {
        int status = await GetPlanyAsync(queryString);

        status.Should().Be(StatusCodes.Status400BadRequest);
        _sender.Verify(sender => sender.Send(It.IsAny<GetPlanStatisticsQuery>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    private Task<int> GetPlanyAsync(string queryString) =>
        ControllerAction.GetAsync<StatisticsController>(nameof(StatisticsController.GetPlany), queryString, _sender.Object);
}
