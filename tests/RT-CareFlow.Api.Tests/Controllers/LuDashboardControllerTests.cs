using MediatR;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Api.Controllers;
using RT_CareFlow.Api.Tests.TestSupport;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;

namespace RT_CareFlow.Api.Tests.Controllers;

[TestFixture]
public class LuDashboardControllerTests
{
    private Mock<ISender> _sender = null!;

    [SetUp]
    public void SetUp()
    {
        _sender = new Mock<ISender>();
        _sender
            .Setup(sender => sender.Send(It.IsAny<GetLuDashboardQuery>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new LuDashboardDto(new DateOnly(2026, 11, 10), [], new LuDashboardKpisDto(0, 0, 0, 0, 0), []));
    }

    [TestCase("?date=2026-11-10", 2026, 11, 10)]
    [TestCase("?date=2028-02-29", 2028, 2, 29, Description = "leap day")]
    [TestCase("?date=0001-01-04", 1, 1, 4, Description = "the first day with two days before it and room for the UTC bound")]
    [TestCase("?date=9999-12-28", 9999, 12, 28, Description = "the last day with two days after it and room for the UTC bound")]
    public async Task Get_DateInIsoFormat_AsksForTheDashboardOfThatDay(string queryString, int year, int month, int day)
    {
        int status = await GetAsync(queryString);

        status.Should().Be(StatusCodes.Status200OK);
        _sender.Verify(sender => sender.Send(new GetLuDashboardQuery(new DateOnly(year, month, day)), It.IsAny<CancellationToken>()), Times.Once);
    }

    [TestCase("", Description = "no date")]
    [TestCase("?date=", Description = "empty date")]
    [TestCase("?date=11-10-2026", Description = "another order")]
    [TestCase("?date=10.11.2026", Description = "Czech format")]
    [TestCase("?date=2026-11-10T00:00:00", Description = "with a time")]
    [TestCase("?date=2026-02-30", Description = "not a day of the calendar")]
    [TestCase("?date=2026-1-5", Description = "without leading zeros")]
    [TestCase("?date=0001-01-03", Description = "too close to the start of the calendar")]
    [TestCase("?date=9999-12-29", Description = "too close to the end of the calendar")]
    [TestCase("?date=9999-12-31")]
    public async Task Get_DateMissingOrNotAValidDayInIsoFormat_RespondsBadRequestWithoutAsking(string queryString)
    {
        int status = await GetAsync(queryString);

        status.Should().Be(StatusCodes.Status400BadRequest);
        _sender.Verify(sender => sender.Send(It.IsAny<GetLuDashboardQuery>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Test]
    public void Constructor_NoSender_Throws()
    {
        Action create = () => _ = new LuDashboardController(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private Task<int> GetAsync(string queryString) =>
        ControllerAction.GetAsync<LuDashboardController>(nameof(LuDashboardController.Get), queryString, _sender.Object);
}
