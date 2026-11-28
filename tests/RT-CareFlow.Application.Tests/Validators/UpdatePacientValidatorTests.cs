using FluentValidation.Results;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Validators;

namespace RT_CareFlow.Application.Tests.Validators;

[TestFixture]
public class UpdatePacientValidatorTests
{
    private UpdatePacientValidator _validator = null!;

    [SetUp]
    public void SetUp() => _validator = new UpdatePacientValidator();

    [Test]
    public void Validate_IdentifierAndBothNames_IsValid()
    {
        _validator.Validate(new UpdatePacientCommand(38382, "Kowalski", "Zdeněk")).IsValid.Should().BeTrue();
    }

    [Test]
    public void Validate_IdentifierNotPositive_ReportsTheIdentifier()
    {
        ValidationResult result = _validator.Validate(new UpdatePacientCommand(0, "Kowalski", "Zdeněk"));

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be("PacientId");
    }

    [TestCase("", "Zdeněk", "LastName")]
    [TestCase("Kowalski", " ", "FirstName")]
    public void Validate_NameMissing_ReportsThatName(string lastName, string firstName, string expectedProperty)
    {
        ValidationResult result = _validator.Validate(new UpdatePacientCommand(38382, lastName, firstName));

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be(expectedProperty);
    }

    [Test]
    public void Validate_NameLongerThanTheColumn_ReportsThatName()
    {
        ValidationResult result = _validator.Validate(new UpdatePacientCommand(38382, new string('k', 101), "Zdeněk"));

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be("LastName");
    }
}
