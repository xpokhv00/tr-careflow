using FluentValidation.Results;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Validators;

namespace RT_CareFlow.Application.Tests.Validators;

[TestFixture]
public class CreateSerieValidatorTests
{
    private const int NameMaxLength = 255;

    private CreateSerieValidator _validator = null!;

    [SetUp]
    public void SetUp() => _validator = new CreateSerieValidator();

    [Test]
    public void Validate_PatientAndName_IsValid()
    {
        ValidationResult result = _validator.Validate(Command());

        result.IsValid.Should().BeTrue();
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void Validate_PatientIdNotPositive_ReportsThePatient(int patientId)
    {
        ValidationResult result = _validator.Validate(Command() with { PacientId = patientId });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreateSerieCommand.PacientId));
    }

    [TestCase("")]
    [TestCase("   ")]
    public void Validate_NameEmpty_ReportsTheName(string name)
    {
        ValidationResult result = _validator.Validate(Command() with { Name = name });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreateSerieCommand.Name));
    }

    [Test]
    public void Validate_NameOfTheLongestAllowedLength_IsValid()
    {
        ValidationResult result = _validator.Validate(Command() with { Name = new string('C', NameMaxLength) });

        result.IsValid.Should().BeTrue();
    }

    [Test]
    public void Validate_NameOverTheLimit_ReportsTheName()
    {
        ValidationResult result = _validator.Validate(Command() with { Name = new string('C', NameMaxLength + 1) });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreateSerieCommand.Name));
    }

    private static CreateSerieCommand Command() => new(
        PacientId: 38382,
        Name: "C1",
        CtSimDatum: new DateOnly(2026, 11, 23),
        StazeniUzivatelId: null,
        StazenoDatumCas: null,
        KonturaceUzivatelId: null,
        KonturaceDatumCas: null,
        ZahajeniDatum: new DateOnly(2026, 12, 7),
        ZakresleniDatum: null,
        PlanovaniUzivatelId: null,
        PlanovaniDatumCas: null,
        Note: null);
}

[TestFixture]
public class UpdateSerieValidatorTests
{
    private const int NameMaxLength = 255;

    private UpdateSerieValidator _validator = null!;

    [SetUp]
    public void SetUp() => _validator = new UpdateSerieValidator();

    [Test]
    public void Validate_IdentifierAndName_IsValid()
    {
        ValidationResult result = _validator.Validate(Command());

        result.IsValid.Should().BeTrue();
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void Validate_SeriesIdNotPositive_ReportsTheIdentifier(int seriesId)
    {
        ValidationResult result = _validator.Validate(Command() with { SerieId = seriesId });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(UpdateSerieCommand.SerieId));
    }

    [TestCase("")]
    [TestCase("   ")]
    public void Validate_NameEmpty_ReportsTheName(string name)
    {
        ValidationResult result = _validator.Validate(Command() with { Name = name });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(UpdateSerieCommand.Name));
    }

    [Test]
    public void Validate_NameOfTheLongestAllowedLength_IsValid()
    {
        ValidationResult result = _validator.Validate(Command() with { Name = new string('C', NameMaxLength) });

        result.IsValid.Should().BeTrue();
    }

    [Test]
    public void Validate_NameOverTheLimit_ReportsTheName()
    {
        ValidationResult result = _validator.Validate(Command() with { Name = new string('C', NameMaxLength + 1) });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(UpdateSerieCommand.Name));
    }

    private static UpdateSerieCommand Command() => new(
        SerieId: 38382,
        Name: "C1",
        CtSimDatum: new DateOnly(2026, 11, 23),
        StazeniUzivatelId: null,
        StazenoDatumCas: null,
        KonturaceUzivatelId: null,
        KonturaceDatumCas: null,
        ZahajeniDatum: new DateOnly(2026, 12, 7),
        ZakresleniDatum: null,
        PlanovaniUzivatelId: null,
        PlanovaniDatumCas: null,
        Note: null);
}
