using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Handlers;

namespace RT_CareFlow.Application.Tests.Handlers;

[TestFixture]
public class ImportParsingTests
{
    private const string BirthNumber = "9001011234";
    private const string Header = "PatientId;LastName;FirstName;CourseId;CtSimDate";
    private const int PersonNameMaxLength = 100;
    private const int CourseIdMaxLength = 255;

    [Test]
    public void Parse_ValidRecord_ReturnsItsValuesWithoutErrors()
    {
        ImportPacientItem item = Item();

        ImportParsing.Parsed parsed = ImportParsing.Parse(item);

        parsed.Should().BeEquivalentTo(new
        {
            RodneCislo = BirthNumber,
            LastName = "Novák",
            FirstName = "Jan",
            CourseId = "C2.1",
            CtSimDatum = new DateOnly(2026, 11, 30),
        });
        parsed.Chyby.Should().BeEmpty();
    }

    [TestCase("9001011234")]
    [TestCase("900101/1234")]
    [TestCase("  9001011234  ")]
    [TestCase(" 900101/1234 ")]
    public void Parse_BirthNumberWithSlashOrSurroundingSpaces_IsNormalisedToTenDigits(string received)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(patientId: received));

        parsed.RodneCislo.Should().Be(BirthNumber);
        parsed.Chyby.Should().BeEmpty();
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    [TestCase("900101123")]
    [TestCase("90010112345")]
    [TestCase("90010112ab")]
    [TestCase("900101-1234")]
    [TestCase("900101 1234")]
    public void Parse_BirthNumberThatIsNotTenDigits_ReportsItWithTheReceivedValue(string? received)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(patientId: received));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be($"patientId musí mít 10 číslic (přijato: '{received}')");
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void Parse_MissingLastName_ReportsRequiredField(string? lastName)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(lastName: lastName));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be("lastName je povinné");
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void Parse_MissingFirstName_ReportsRequiredField(string? firstName)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(firstName: firstName));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be("firstName je povinné");
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void Parse_MissingCourseId_ReportsRequiredField(string? courseId)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(courseId: courseId));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be("courseId je povinné");
    }

    [Test]
    public void Parse_EveryValueMissing_ReportsEveryRequiredFieldAndStillReturnsTheRecord()
    {
        var item = new ImportPacientItem(null, null, null, null, null);

        ImportParsing.Parsed parsed = ImportParsing.Parse(item);

        parsed.Chyby.Should().Equal(
            "patientId musí mít 10 číslic (přijato: '')",
            "lastName je povinné",
            "firstName je povinné",
            "courseId je povinné");
        parsed.Should().BeEquivalentTo(new { RodneCislo = "", LastName = "", FirstName = "", CourseId = "", CtSimDatum = (DateOnly?)null });
    }

    [Test]
    public void Parse_TextValuesWithSurroundingSpaces_AreTrimmed()
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(lastName: "  Novák ", firstName: " Jan  ", courseId: " C2.1 "));

        parsed.Should().BeEquivalentTo(new { LastName = "Novák", FirstName = "Jan", CourseId = "C2.1" });
        parsed.Chyby.Should().BeEmpty();
    }

    [Test]
    public void Parse_NamesOfTheLongestAllowedLength_AreAccepted()
    {
        string longestName = new('a', PersonNameMaxLength);

        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(lastName: longestName, firstName: longestName));

        parsed.Chyby.Should().BeEmpty();
        parsed.LastName.Should().Be(longestName);
        parsed.FirstName.Should().Be(longestName);
    }

    [Test]
    public void Parse_LastNameOverTheLimit_ReportsItAndShortensTheValue()
    {
        string tooLong = new('a', PersonNameMaxLength + 1);

        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(lastName: tooLong));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be("lastName je delší než 100 znaků");
        parsed.LastName.Should().HaveLength(PersonNameMaxLength);
    }

    [Test]
    public void Parse_FirstNameOverTheLimit_ReportsItAndShortensTheValue()
    {
        string tooLong = new('a', PersonNameMaxLength + 1);

        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(firstName: tooLong));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be("firstName je delší než 100 znaků");
        parsed.FirstName.Should().HaveLength(PersonNameMaxLength);
    }

    [Test]
    public void Parse_CourseIdOfTheLongestAllowedLength_IsAccepted()
    {
        string longestCourseId = "C" + new string('1', CourseIdMaxLength - 1);

        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(courseId: longestCourseId));

        parsed.Chyby.Should().BeEmpty();
        parsed.CourseId.Should().Be(longestCourseId);
    }

    [Test]
    public void Parse_CourseIdOverTheLimit_ReportsItAndShortensTheValue()
    {
        string tooLong = "C" + new string('1', CourseIdMaxLength);

        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(courseId: tooLong));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be("courseId je delší než 255 znaků");
        parsed.CourseId.Should().HaveLength(CourseIdMaxLength);
    }

    [TestCase("2026-03-05")]
    [TestCase("05.03.2026")]
    [TestCase("5.3.2026")]
    [TestCase("  2026-03-05  ")]
    public void Parse_CtSimDateInSupportedFormat_ReturnsTheDate(string received)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(ctSimDate: received));

        parsed.CtSimDatum.Should().Be(new DateOnly(2026, 3, 5));
        parsed.Chyby.Should().BeEmpty();
    }

    [TestCase("2026/03/05")]
    [TestCase("03/05/2026")]
    [TestCase("5.3.26")]
    [TestCase("31.02.2026")]
    [TestCase("2026-13-01")]
    [TestCase("2026-03-05T10:00:00")]
    [TestCase("zítra")]
    public void Parse_CtSimDateInAnotherFormatOrImpossible_ReportsItAndReturnsNoDate(string received)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(ctSimDate: received));

        parsed.Chyby.Should().ContainSingle().Which.Should().Be(
            $"ctSimDate má neplatný formát (přijato: '{received}', očekáváno RRRR-MM-DD nebo DD.MM.RRRR)");
        parsed.CtSimDatum.Should().BeNull();
    }

    [TestCase(null)]
    [TestCase("")]
    [TestCase("   ")]
    public void Parse_NoCtSimDate_IsValidWithoutDate(string? ctSimDate)
    {
        ImportParsing.Parsed parsed = ImportParsing.Parse(Item(ctSimDate: ctSimDate));

        parsed.CtSimDatum.Should().BeNull();
        parsed.Chyby.Should().BeEmpty();
    }

    [TestCase("C2.1", "C2")]
    [TestCase("C10.2", "C10")]
    [TestCase("C2.1.3", "C2")]
    [TestCase("C2.", "C2")]
    public void SerieName_CourseIdWithDot_ReturnsThePartBeforeTheFirstDot(string courseId, string expected)
    {
        string seriesName = ImportParsing.SerieName(courseId);

        seriesName.Should().Be(expected);
    }

    [TestCase("C2")]
    [TestCase(".1")]
    public void SerieName_CourseIdWithoutSeriesPart_ReturnsTheWholeIdentifier(string courseId)
    {
        string seriesName = ImportParsing.SerieName(courseId);

        seriesName.Should().Be(courseId);
    }

    [Test]
    public void ParseCsv_SemicolonSeparatedFile_ReturnsOneItemPerDataRow()
    {
        const string Csv = Header + "\n9001011234;Novák;Jan;C2.1;2026-11-30\n8552035678;Svobodová;Marie;C1.1;01.12.2026";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().Equal(
            new ImportPacientItem("9001011234", "Novák", "Jan", "C2.1", "2026-11-30"),
            new ImportPacientItem("8552035678", "Svobodová", "Marie", "C1.1", "01.12.2026"));
    }

    [Test]
    public void ParseCsv_CommaSeparatedFile_DetectsTheSeparator()
    {
        const string Csv = "PatientId,LastName,FirstName,CourseId,CtSimDate\n9001011234,Novák,Jan,C2.1,2026-11-30";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().Equal(new ImportPacientItem("9001011234", "Novák", "Jan", "C2.1", "2026-11-30"));
    }

    [Test]
    public void ParseCsv_HeaderInAnotherOrderAndCase_MapsColumnsByName()
    {
        const string Csv = "ctsimdate;COURSEID;firstName;LASTNAME;patientid\n2026-11-30;C2.1;Jan;Novák;9001011234";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().Equal(new ImportPacientItem("9001011234", "Novák", "Jan", "C2.1", "2026-11-30"));
    }

    [Test]
    public void ParseCsv_FileStartingWithByteOrderMark_StillFindsTheFirstColumn()
    {
        const string Csv = "﻿" + Header + "\n9001011234;Novák;Jan;C2.1;2026-11-30";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().ContainSingle().Which.PatientId.Should().Be("9001011234");
    }

    [TestCase("\n")]
    [TestCase("\r\n")]
    [TestCase("\r")]
    public void ParseCsv_AnyLineEnding_SplitsTheRows(string lineEnding)
    {
        string csv = string.Join(lineEnding, Header, "9001011234;Novák;Jan;C2.1;2026-11-30", "8552035678;Svobodová;Marie;C1.1;");

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(csv);

        error.Should().BeNull();
        items.Select(item => item.PatientId).Should().Equal("9001011234", "8552035678");
    }

    [Test]
    public void ParseCsv_BlankLinesBetweenAndAfterRows_AreSkipped()
    {
        const string Csv = Header + "\n\n9001011234;Novák;Jan;C2.1;2026-11-30\n   \n8552035678;Svobodová;Marie;C1.1;2026-12-01\n\n";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().HaveCount(2);
    }

    [Test]
    public void ParseCsv_QuotedValueWithSeparatorAndEscapedQuote_ReturnsTheTextWithoutQuoting()
    {
        const string Csv = Header + "\n\"9001011234\";\"Nováková; roz. Malá\";\"Jana \"\"Jája\"\"\";C2.1;2026-11-30";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().Equal(new ImportPacientItem("9001011234", "Nováková; roz. Malá", "Jana \"Jája\"", "C2.1", "2026-11-30"));
    }

    [Test]
    public void ParseCsv_ValuesWithSpacesAroundSeparators_AreTrimmed()
    {
        const string Csv = "PatientId ; LastName ; FirstName ; CourseId ; CtSimDate\n 9001011234 ; Novák ; Jan ; C2.1 ; 2026-11-30 ";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().Equal(new ImportPacientItem("9001011234", "Novák", "Jan", "C2.1", "2026-11-30"));
    }

    [Test]
    public void ParseCsv_RowWithFewerValuesThanTheHeader_LeavesTheMissingValuesEmpty()
    {
        const string Csv = Header + "\n9001011234;Novák";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().Equal(new ImportPacientItem("9001011234", "Novák", null, null, null));
    }

    [Test]
    public void ParseCsv_ColumnsTheImportDoesNotKnow_AreIgnored()
    {
        const string Csv = "Clinic;PatientId;LastName;FirstName;CourseId;CtSimDate;Note\nRT1;9001011234;Novák;Jan;C2.1;2026-11-30;urgent";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().BeNull();
        items.Should().Equal(new ImportPacientItem("9001011234", "Novák", "Jan", "C2.1", "2026-11-30"));
    }

    [Test]
    public void ParseCsv_HeaderWithoutSomeColumns_ReturnsFileErrorNamingThem()
    {
        const string Csv = "PatientId;LastName;CourseId\n9001011234;Novák;C2.1";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().Be("V hlavičce chybí sloupce: FirstName, CtSimDate (očekáváno: PatientId;LastName;FirstName;CourseId;CtSimDate)");
        items.Should().BeEmpty();
    }

    [Test]
    public void ParseCsv_FileWithoutHeaderRow_ReturnsFileErrorAboutTheHeader()
    {
        const string Csv = "9001011234;Novák;Jan;C2.1;2026-11-30";

        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(Csv);

        error.Should().StartWith("V hlavičce chybí sloupce: PatientId, LastName, FirstName, CourseId, CtSimDate");
        items.Should().BeEmpty();
    }

    [TestCase("")]
    [TestCase("   ")]
    [TestCase("\r\n\r\n")]
    public void ParseCsv_FileWithoutAnyContent_ReturnsFileError(string csv)
    {
        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(csv);

        error.Should().Be("Soubor je prázdný");
        items.Should().BeEmpty();
    }

    [TestCase(Header)]
    [TestCase(Header + "\r\n")]
    public void ParseCsv_HeaderWithoutDataRows_ReturnsFileError(string csv)
    {
        (List<ImportPacientItem> items, string? error) = ImportParsing.ParseCsv(csv);

        error.Should().Be("Soubor neobsahuje žádné záznamy (jen hlavičku)");
        items.Should().BeEmpty();
    }

    private static ImportPacientItem Item(
        string? patientId = BirthNumber,
        string? lastName = "Novák",
        string? firstName = "Jan",
        string? courseId = "C2.1",
        string? ctSimDate = "2026-11-30") =>
        new(patientId, lastName, firstName, courseId, ctSimDate);
}
