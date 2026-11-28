using RT_CareFlow.Application.LegacyMigration.Reading;

namespace RT_CareFlow.Application.Tests.LegacyMigration;

[TestFixture]
public class LegacyRecordTests
{
    [Test]
    public void GetInt_NativeAndTextNumbers_ReturnsNumber()
    {
        LegacyRecord record = Record(("A", 7), ("B", 7L), ("C", "7"), ("D", 7m));

        record.GetInt("A").Should().Be(7);
        record.GetInt("B").Should().Be(7);
        record.GetInt("C").Should().Be(7);
        record.GetInt("D").Should().Be(7);
    }

    [Test]
    public void GetInt_MissingNullOrDatabaseNull_ReturnsNull()
    {
        LegacyRecord record = Record(("A", null), ("B", DBNull.Value), ("C", "  "));

        record.GetInt("A").Should().BeNull();
        record.GetInt("B").Should().BeNull();
        record.GetInt("C").Should().BeNull();
        record.GetInt("Missing").Should().BeNull();
    }

    [Test]
    public void GetInt_TextThatIsNotANumber_ThrowsNamingTableAndColumn()
    {
        LegacyRecord record = Record(("ID_lekar", "abc"));

        Action read = () => record.GetInt("ID_lekar");

        read.Should().Throw<FormatException>().WithMessage("*TBL_Test.ID_lekar*'abc'*");
    }

    [Test]
    public void GetText_ColumnNameInDifferentCase_IsFound()
    {
        LegacyRecord record = Record(("Prijmeni", "Novák"));

        record.GetText("PRIJMENI").Should().Be("Novák");
    }

    [Test]
    public void GetText_BlankValue_ReturnsNull()
    {
        LegacyRecord record = Record(("Poznamka", "   "));

        record.GetText("Poznamka").Should().BeNull();
    }

    [Test]
    public void GetText_SurroundingWhiteSpace_IsTrimmed()
    {
        LegacyRecord record = Record(("Nazev", "  LU1 "));

        record.GetText("Nazev").Should().Be("LU1");
    }

    [TestCase(true, true)]
    [TestCase(1, true)]
    [TestCase(0L, false)]
    [TestCase("1", true)]
    [TestCase("false", false)]
    public void GetFlag_SupportedRepresentations_ReturnsFlag(object value, bool expected)
    {
        LegacyRecord record = Record(("Aktivni", value));

        record.GetFlag("Aktivni", fallback: !expected).Should().Be(expected);
    }

    [Test]
    public void GetFlag_MissingColumn_ReturnsFallback()
    {
        LegacyRecord record = Record();

        record.GetFlag("Aktivni", fallback: true).Should().BeTrue();
    }

    [Test]
    public void GetDateTime_SqlLiteral_ReturnsLocalTime()
    {
        LegacyRecord record = Record(("VytvorenoDatumCas", "2026-08-31 14:00:25"));

        record.GetDateTime("VytvorenoDatumCas").Should().Be(new DateTime(2026, 8, 31, 14, 0, 25));
    }

    [Test]
    public void GetDateTime_ValueComputedByDatabase_ReturnsNull()
    {
        LegacyRecord record = Record(("StazenoDatumCas", new SqlComputedValue("SYSDATETIME")));

        record.GetDateTime("StazenoDatumCas").Should().BeNull();
    }

    [Test]
    public void GetDate_NativeDateTime_ReturnsDatePart()
    {
        LegacyRecord record = Record(("Zahajeni", new DateTime(2026, 9, 14)));

        record.GetDate("Zahajeni").Should().Be(new DateOnly(2026, 9, 14));
    }

    [Test]
    public void GetDate_TextThatIsNotADate_Throws()
    {
        LegacyRecord record = Record(("Zahajeni", "zítra"));

        Action read = () => record.GetDate("Zahajeni");

        read.Should().Throw<FormatException>().WithMessage("*TBL_Test.Zahajeni*");
    }

    private static LegacyRecord Record(params (string Column, object? Value)[] values) =>
        new("TBL_Test", values.Select(pair => KeyValuePair.Create(pair.Column, pair.Value)));
}
