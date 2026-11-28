using RT_CareFlow.Application.LegacyMigration;
using RT_CareFlow.Application.LegacyMigration.Model;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.LegacyMigration;

namespace RT_CareFlow.Infrastructure.Tests.LegacyMigration;

[TestFixture]
public class AccessLegacyDatasetReaderTests
{
    private AccessLegacyDatasetReader _reader = null!;

    [SetUp]
    public void SetUp() => _reader = new AccessLegacyDatasetReader();

    [Test]
    public void Format_IsAccessDatabase()
    {
        _reader.Format.Should().Be(LegacySourceFormat.AccessDatabase);
    }

    [TestCase("planovani.accdb", true)]
    [TestCase("PLANOVANI.MDB", true)]
    [TestCase("data.sql", false)]
    public void CanRead_SingleFile_DependsOnExtension(string fileName, bool expected)
    {
        _reader.CanRead([new LegacySourceFile(fileName, [])]).Should().Be(expected);
    }

    [Test]
    public void CanRead_SeveralDatabases_ReturnsFalse()
    {
        _reader.CanRead([new LegacySourceFile("a.accdb", []), new LegacySourceFile("b.accdb", [])]).Should().BeFalse();
    }

    [Test]
    public async Task ReadAsync_FileThatIsNotAnAccessDatabase_ThrowsNamingTheFile()
    {
        var file = new LegacySourceFile("planovani.accdb", "this is not a database"u8.ToArray());

        Func<Task> read = () => _reader.ReadAsync([file], CancellationToken.None);

        await read.Should().ThrowAsync<LegacyDataException>().WithMessage("Soubor planovani.accdb nelze přečíst jako databázi Access:*");
    }

    [Test]
    public async Task ReadAsync_AnyOutcome_RemovesTheTemporaryCopyOfTheUpload()
    {
        string[] before = TemporaryCopies();
        var file = new LegacySourceFile("planovani.accdb", "this is not a database"u8.ToArray());

        try
        {
            await _reader.ReadAsync([file], CancellationToken.None);
        }
        catch (LegacyDataException)
        {
            // Expected: the content is not a database.
        }

        TemporaryCopies().Should().BeEquivalentTo(before);
    }

    private static string[] TemporaryCopies() => Directory.GetFiles(Path.GetTempPath(), "rt-careflow-legacy-*");
}
