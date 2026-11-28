using FluentValidation.Results;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Validators;

namespace RT_CareFlow.Application.Tests.Validators;

[TestFixture]
public class CreatePacientValidatorTests
{
    private const int PersonNameMaxLength = 100;

    private CreatePacientValidator _validator = null!;

    [SetUp]
    public void SetUp() => _validator = new CreatePacientValidator();

    [Test]
    public void Validate_TenDigitBirthNumberAndName_IsValid()
    {
        ValidationResult result = _validator.Validate(Command());

        result.IsValid.Should().BeTrue();
    }

    [TestCase("")]
    [TestCase("900101123")]
    [TestCase("90010112345")]
    [TestCase("90010112ab")]
    [TestCase("900101/1234")]
    [TestCase("900101 123")]
    public void Validate_BirthNumberThatIsNotTenDigits_ReportsTheBirthNumber(string birthNumber)
    {
        ValidationResult result = _validator.Validate(Command() with { RodneCislo = birthNumber });

        result.IsValid.Should().BeFalse();
        result.Errors.Should().OnlyContain(failure => failure.PropertyName == nameof(CreatePacientCommand.RodneCislo));
    }

    [Test]
    public void Validate_BirthNumberOfDigitsFromAnotherScript_ReportsTheBirthNumber()
    {
        ValidationResult result = _validator.Validate(Command() with { RodneCislo = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669" });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreatePacientCommand.RodneCislo));
    }

    [Test]
    public void Validate_BirthNumberOfTheRightLengthWithLetters_ExplainsThatDigitsAreExpected()
    {
        ValidationResult result = _validator.Validate(Command() with { RodneCislo = "90010112ab" });

        result.Errors.Should().ContainSingle().Which.ErrorMessage.Should().Be("Rodné číslo musí mít 10 číslic.");
    }

    [TestCase("")]
    [TestCase("   ")]
    public void Validate_LastNameEmpty_ReportsTheLastName(string lastName)
    {
        ValidationResult result = _validator.Validate(Command() with { LastName = lastName });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreatePacientCommand.LastName));
    }

    [TestCase("")]
    [TestCase("   ")]
    public void Validate_FirstNameEmpty_ReportsTheFirstName(string firstName)
    {
        ValidationResult result = _validator.Validate(Command() with { FirstName = firstName });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreatePacientCommand.FirstName));
    }

    [Test]
    public void Validate_NamesOfTheLongestAllowedLength_AreValid()
    {
        string longestName = new('a', PersonNameMaxLength);

        ValidationResult result = _validator.Validate(Command() with { LastName = longestName, FirstName = longestName });

        result.IsValid.Should().BeTrue();
    }

    [Test]
    public void Validate_LastNameOverTheLimit_ReportsTheLastName()
    {
        ValidationResult result = _validator.Validate(Command() with { LastName = new string('a', PersonNameMaxLength + 1) });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreatePacientCommand.LastName));
    }

    [Test]
    public void Validate_FirstNameOverTheLimit_ReportsTheFirstName()
    {
        ValidationResult result = _validator.Validate(Command() with { FirstName = new string('a', PersonNameMaxLength + 1) });

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(nameof(CreatePacientCommand.FirstName));
    }

    [Test]
    public void Validate_EverythingMissing_ReportsEveryProperty()
    {
        ValidationResult result = _validator.Validate(new CreatePacientCommand("", "", ""));

        result.Errors.Select(failure => failure.PropertyName).Distinct().Should().BeEquivalentTo(
            nameof(CreatePacientCommand.RodneCislo),
            nameof(CreatePacientCommand.LastName),
            nameof(CreatePacientCommand.FirstName));
    }

    private static CreatePacientCommand Command() => new("9001011234", "Novák", "Jan");
}
