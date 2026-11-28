using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Persistence;

namespace RT_CareFlow.Infrastructure.Tests.Persistence;

/// <summary>
/// The import enums are stored by name, in columns guarded by the CHECK constraints of <c>schema.sql</c>.
/// The stored texts and the column sizes therefore must not change.
/// </summary>
[TestFixture]
public class ImportEnumStorageTests
{
    private AppDbContext _db = null!;

    [SetUp]
    public void SetUp()
    {
        // Building the SQL Server model needs no connection; the server name is never used.
        DbContextOptions<AppDbContext> options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlServer("Server=unused;Database=unused")
            .Options;
        _db = new AppDbContext(options, Mock.Of<IHttpContextAccessor>());
    }

    [TearDown]
    public void TearDown() => _db.Dispose();

    [TestCase(ImportStav.Prijato, "Prijato")]
    [TestCase(ImportStav.Zpracovano, "Zpracovano")]
    [TestCase(ImportStav.Duplicita, "Duplicita")]
    [TestCase(ImportStav.Zamitnuto, "Zamitnuto")]
    [TestCase(ImportStav.Chyba, "Chyba")]
    public void ImportZaznamStav_AnyState_IsStoredAndReadAsItsName(ImportStav state, string stored)
    {
        ValueConverter converter = ConverterOf<ImportZaznam>(nameof(ImportZaznam.Stav));

        object? written = converter.ConvertToProvider(state);
        object? read = converter.ConvertFromProvider(stored);

        written.Should().Be(stored);
        read.Should().Be(state);
    }

    [TestCase(ImportDavkaStav.Prijato, "Prijato")]
    [TestCase(ImportDavkaStav.CastecneChyba, "CastecneChyba")]
    [TestCase(ImportDavkaStav.Chyba, "Chyba")]
    public void ImportDavkaStav_AnyOutcome_IsStoredAndReadAsItsName(ImportDavkaStav outcome, string stored)
    {
        ValueConverter converter = ConverterOf<ImportDavka>(nameof(ImportDavka.Stav));

        object? written = converter.ConvertToProvider(outcome);
        object? read = converter.ConvertFromProvider(stored);

        written.Should().Be(stored);
        read.Should().Be(outcome);
    }

    [TestCase(ImportDavkaTyp.API, "API")]
    [TestCase(ImportDavkaTyp.CSV, "CSV")]
    public void ImportDavkaTyp_AnyChannel_IsStoredAndReadAsItsName(ImportDavkaTyp channel, string stored)
    {
        ValueConverter converter = ConverterOf<ImportDavka>(nameof(ImportDavka.Typ));

        object? written = converter.ConvertToProvider(channel);
        object? read = converter.ConvertFromProvider(stored);

        written.Should().Be(stored);
        read.Should().Be(channel);
    }

    [Test]
    public void Model_ImportEnumColumns_KeepTheirTextTypeAndSize()
    {
        string[] columnTypes =
        [
            ColumnOf<ImportZaznam>(nameof(ImportZaznam.Stav)).GetColumnType(),
            ColumnOf<ImportDavka>(nameof(ImportDavka.Stav)).GetColumnType(),
            ColumnOf<ImportDavka>(nameof(ImportDavka.Typ)).GetColumnType(),
        ];

        columnTypes.Should().Equal("nvarchar(20)", "nvarchar(20)", "nvarchar(10)");
    }

    private IProperty ColumnOf<TEntity>(string propertyName) =>
        _db.Model.FindEntityType(typeof(TEntity))!.FindProperty(propertyName)!;

    private ValueConverter ConverterOf<TEntity>(string propertyName) =>
        ColumnOf<TEntity>(propertyName).GetTypeMapping().Converter!;
}
