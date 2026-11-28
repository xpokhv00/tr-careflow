using RT_CareFlow.Application.LegacyMigration;

namespace RT_CareFlow.Application.Tests.LegacyMigration;

[TestFixture]
public class BirthNumberTests
{
    [TestCase("900101/1234", "9001011234")]
    [TestCase(" 9001011234 ", "9001011234")]
    [TestCase("900101 1234", "9001011234")]
    [TestCase(null, "")]
    public void Normalize_SeparatorsAndWhiteSpace_AreRemoved(string? raw, string expected)
    {
        BirthNumber.Normalize(raw).Should().Be(expected);
    }

    [TestCase("9001011234", true)]
    [TestCase("333333", false)]
    [TestCase("90010112345", false)]
    [TestCase("90010112A4", false)]
    [TestCase("", false)]
    public void IsValid_RequiresExactlyTenDigits(string normalized, bool expected)
    {
        BirthNumber.IsValid(normalized).Should().Be(expected);
    }
}
