using RT_CareFlow.Application.Common;

namespace RT_CareFlow.Application.Tests.Common;

[TestFixture]
public class PagingTests
{
    [TestCase(1, 1)]
    [TestCase(7, 7)]
    [TestCase(0, 1)]
    [TestCase(-5, 1)]
    public void Normalize_Page_IsAtLeastOne(int requested, int expected)
    {
        Paging.Normalize(requested, pageSize: 20).Page.Should().Be(expected);
    }

    [TestCase(20, 20)]
    [TestCase(Paging.MaxPageSize, Paging.MaxPageSize)]
    [TestCase(0, 1)]
    [TestCase(-10, 1)]
    [TestCase(Paging.MaxPageSize + 1, Paging.MaxPageSize)]
    public void Normalize_PageSize_StaysWithinTheAllowedRange(int requested, int expected)
    {
        Paging.Normalize(page: 1, requested).PageSize.Should().Be(expected);
    }
}
