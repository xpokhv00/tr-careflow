using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Reading;
using RT_CareFlow.Application.LegacyMigration.Reading.SqlScripts;

namespace RT_CareFlow.Application.Tests.LegacyMigration;

[TestFixture]
public class SqlInsertParserTests
{
    [Test]
    public void Parse_InsertWithSeveralRows_ReturnsTableColumnsAndTypedValues()
    {
        const string Script = """
            INSERT INTO dbo.Urychlovac (UrychlovacID, Nazev, Aktivni)
            VALUES
                (3, 'LU1', 1),
                (4, 'LU2', 0);
            """;

        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse(Script);

        statements.Should().ContainSingle();
        statements[0].Table.Should().Be("Urychlovac");
        statements[0].Columns.Should().Equal("UrychlovacID", "Nazev", "Aktivni");
        statements[0].Rows.Should().HaveCount(2);
        statements[0].Rows[0].Should().Equal(3L, "LU1", 1L);
        statements[0].Rows[1].Should().Equal(4L, "LU2", 0L);
    }

    [Test]
    public void Parse_UnicodeLiteralWithEscapedQuote_ReturnsUnescapedText()
    {
        const string Script = "INSERT INTO Pacient (Prijmeni, Jmeno) VALUES (N'O''Brien', N'Zdeněk');";

        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse(Script);

        statements[0].Rows[0].Should().Equal("O'Brien", "Zdeněk");
    }

    [Test]
    public void Parse_NullAndDatabaseFunction_ReturnsNullAndComputedValue()
    {
        const string Script = "INSERT INTO Serie (ZakresleniDatum, StazenoDatumCas) VALUES (NULL, SYSDATETIME());";

        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse(Script);

        statements[0].Rows[0][0].Should().BeNull();
        statements[0].Rows[0][1].Should().Be(new SqlComputedValue("SYSDATETIME"));
    }

    [Test]
    public void Parse_BracketedSchemaQualifiedName_ReturnsBareTableAndColumnNames()
    {
        const string Script = "INSERT INTO [dbo].[Kurz] ([KurzID], [Nazev]) VALUES (46917, N'C1.1');";

        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse(Script);

        statements[0].Table.Should().Be("Kurz");
        statements[0].Columns.Should().Equal("KurzID", "Nazev");
    }

    [Test]
    public void Parse_NegativeAndDecimalNumbers_ReturnsSignedValues()
    {
        const string Script = "INSERT INTO Technika (PocetDnuPlanovani, Koeficient) VALUES (-3, 1.5);";

        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse(Script);

        statements[0].Rows[0].Should().Equal(-3L, 1.5m);
    }

    [Test]
    public void Parse_ScriptWithOtherStatementsAndComments_ReturnsOnlyInserts()
    {
        const string Script = """
            -- fills the accelerators
            SET IDENTITY_INSERT dbo.Urychlovac ON;
            GO
            /* multi
               line */
            INSERT INTO dbo.Urychlovac (UrychlovacID) VALUES (3);
            GO
            SET IDENTITY_INSERT dbo.Urychlovac OFF;
            GO
            INSERT INTO dbo.Lokalita (LokalitaID) VALUES (80);
            """;

        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse(Script);

        statements.Select(statement => statement.Table).Should().Equal("Urychlovac", "Lokalita");
    }

    [Test]
    public void Parse_KeywordInsideTextLiteral_IsNotTreatedAsStatement()
    {
        const string Script = "INSERT INTO Serie (Poznamka) VALUES (N'INSERT INTO x (a) VALUES (1), nové CT');";

        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse(Script);

        statements.Should().ContainSingle();
        statements[0].Rows[0].Should().Equal("INSERT INTO x (a) VALUES (1), nové CT");
    }

    [Test]
    public void Parse_RowWithWrongNumberOfValues_ThrowsWithLineNumber()
    {
        const string Script = "INSERT INTO Kurz (KurzID, Nazev)\nVALUES\n    (1, 'C1.1'),\n    (2);";

        Action parse = () => SqlInsertParser.Parse(Script);

        parse.Should().Throw<LegacyDataException>().WithMessage("Řádek 4:*počet hodnot (1)*počtu sloupců (2)*");
    }

    [Test]
    public void Parse_InsertWithoutColumnList_Throws()
    {
        const string Script = "INSERT INTO Kurz VALUES (1, 'C1.1');";

        Action parse = () => SqlInsertParser.Parse(Script);

        parse.Should().Throw<LegacyDataException>().WithMessage("*INSERT bez sloupců není podporován*");
    }

    [Test]
    public void Parse_InsertFromSelect_Throws()
    {
        const string Script = "INSERT INTO Kurz (KurzID) SELECT ID FROM Stary;";

        Action parse = () => SqlInsertParser.Parse(Script);

        parse.Should().Throw<LegacyDataException>().WithMessage("*INSERT … VALUES*");
    }

    [Test]
    public void Parse_UnterminatedTextLiteral_Throws()
    {
        const string Script = "INSERT INTO Kurz (Nazev) VALUES ('C1.1);";

        Action parse = () => SqlInsertParser.Parse(Script);

        parse.Should().Throw<LegacyDataException>().WithMessage("*neukončený text*");
    }

    [Test]
    public void Parse_ScriptWithoutInsert_ReturnsNoStatements()
    {
        IReadOnlyList<SqlInsertStatement> statements = SqlInsertParser.Parse("CREATE TABLE dbo.Kurz (KurzID INT);");

        statements.Should().BeEmpty();
    }
}
