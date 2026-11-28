using FluentValidation.Results;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Validators;

namespace RT_CareFlow.Application.Tests.Validators;

[TestFixture]
public class CreateKurzValidatorTests
{
    private const int NameMaxLength = 255;

    private CreateKurzValidator _validator = null!;

    [SetUp]
    public void SetUp() => _validator = new CreateKurzValidator();

    [Test]
    public void Validate_SeriesAndName_IsValid()
    {
        ValidationResult result = _validator.Validate(Command());

        result.IsValid.Should().BeTrue();
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void Validate_SeriesIdNotPositive_ReportsTheSeries(int seriesId)
    {
        ValidationResult result = _validator.Validate(Command() with { SerieId = seriesId });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreateKurzCommand.SerieId));
    }

    [TestCase("")]
    [TestCase("   ")]
    public void Validate_NameEmpty_ReportsTheName(string name)
    {
        ValidationResult result = _validator.Validate(Command() with { Name = name });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreateKurzCommand.Name));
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

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreateKurzCommand.Name));
    }

    private static CreateKurzCommand Command() => new(
        SerieId: 38382,
        Name: "C1.1",
        LokalitaId: null,
        TechnikaId: null,
        UrychlovacId: null,
        Naplanovano: false,
        Overeno: false,
        Note: null);
}

[TestFixture]
public class UpdateKurzValidatorTests
{
    private const int NameMaxLength = 255;

    private UpdateKurzValidator _validator = null!;

    [SetUp]
    public void SetUp() => _validator = new UpdateKurzValidator();

    [Test]
    public void Validate_IdentifierAndName_IsValid()
    {
        ValidationResult result = _validator.Validate(Command());

        result.IsValid.Should().BeTrue();
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void Validate_CourseIdNotPositive_ReportsTheIdentifier(int courseId)
    {
        ValidationResult result = _validator.Validate(Command() with { KurzId = courseId });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(UpdateKurzCommand.KurzId));
    }

    [TestCase("")]
    [TestCase("   ")]
    public void Validate_NameEmpty_ReportsTheName(string name)
    {
        ValidationResult result = _validator.Validate(Command() with { Name = name });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(UpdateKurzCommand.Name));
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

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(UpdateKurzCommand.Name));
    }

    private static UpdateKurzCommand Command() => new(
        KurzId: 46917,
        Name: "C1.1",
        LokalitaId: null,
        TechnikaId: null,
        UrychlovacId: null,
        Naplanovano: true,
        Overeno: false,
        Note: null);
}
