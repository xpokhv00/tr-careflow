using MediatR;
using Microsoft.AspNetCore.Http;
using RT_CareFlow.Api.Controllers;
using RT_CareFlow.Api.Tests.TestSupport;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Queries;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Api.Tests.Controllers;

[TestFixture]
public class ImportyControllerTests
{
    private Mock<ISender> _sender = null!;

    [SetUp]
    public void SetUp()
    {
        _sender = new Mock<ISender>();
        _sender
            .Setup(sender => sender.Send(It.IsAny<GetImportListQuery>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PagedResult<ImportZaznamDto>([], 0, 1, 50));
    }

    [TestCase("?stav=Prijato", ImportStav.Prijato)]
    [TestCase("?stav=Zpracovano", ImportStav.Zpracovano)]
    [TestCase("?stav=Duplicita", ImportStav.Duplicita)]
    [TestCase("?stav=Zamitnuto", ImportStav.Zamitnuto)]
    [TestCase("?stav=Chyba", ImportStav.Chyba)]
    [TestCase("?stav=prijato", ImportStav.Prijato)]
    public async Task GetList_Stav_AsksForTheRowsInThatState(string queryString, ImportStav expected)
    {
        int status = await GetListAsync(queryString);

        status.Should().Be(StatusCodes.Status200OK);
        _sender.Verify(sender => sender.Send(new GetImportListQuery(expected, 1, 50, null), It.IsAny<CancellationToken>()), Times.Once);
    }

    [TestCase("")]
    [TestCase("?stav=")]
    [TestCase("?stav=%20%20%20")]
    public async Task GetList_NoOrBlankStav_AsksForTheRowsInEveryState(string queryString)
    {
        int status = await GetListAsync(queryString);

        status.Should().Be(StatusCodes.Status200OK);
        _sender.Verify(sender => sender.Send(new GetImportListQuery(null, 1, 50, null), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Test]
    public async Task GetList_StavWithPageAndBatch_PassesThemOn()
    {
        int status = await GetListAsync("?stav=Chyba&page=2&pageSize=500&importDavkaId=7");

        status.Should().Be(StatusCodes.Status200OK);
        _sender.Verify(sender => sender.Send(new GetImportListQuery(ImportStav.Chyba, 2, 500, 7), It.IsAny<CancellationToken>()), Times.Once);
    }

    [TestCase("?stav=NotFound")]
    [TestCase("?stav=Hotovo")]
    public async Task GetList_StavThatIsNotAStateOfAnImportRow_RespondsBadRequestWithoutAsking(string queryString)
    {
        int status = await GetListAsync(queryString);

        status.Should().Be(StatusCodes.Status400BadRequest);
        _sender.Verify(sender => sender.Send(It.IsAny<GetImportListQuery>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    private Task<int> GetListAsync(string queryString) =>
        ControllerAction.GetAsync<ImportyController>(nameof(ImportyController.GetList), queryString, _sender.Object);
}
