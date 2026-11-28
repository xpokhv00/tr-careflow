using FluentValidation.Results;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Validators;

namespace RT_CareFlow.Application.Tests.Validators;

[TestFixture]
public class CodebookValidatorsTests
{
    private const int NameMaxLength = 100;

    [Test]
    public void CreateUrychlovac_NameFilledIn_IsValid()
    {
        new CreateUrychlovacValidator().Validate(new CreateUrychlovacCommand("LU1", "TrueBeam", Aktivni: true)).IsValid.Should().BeTrue();
    }

    [TestCase("")]
    [TestCase("   ")]
    public void CreateUrychlovac_NameMissing_ReportsTheName(string name)
    {
        ValidationResult result = new CreateUrychlovacValidator().Validate(new CreateUrychlovacCommand(name, null, Aktivni: true));

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be("Name");
    }

    [Test]
    public void CreateLokalita_NameLongerThanTheColumn_ReportsTheName()
    {
        var command = new CreateLokalitaCommand(new string('x', NameMaxLength + 1), null, Aktivni: true);

        ValidationResult result = new CreateLokalitaValidator().Validate(command);

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be("Name");
    }

    [Test]
    public void CreateLokalita_NameOfExactlyTheColumnLength_IsValid()
    {
        var command = new CreateLokalitaCommand(new string('x', NameMaxLength), null, Aktivni: true);

        new CreateLokalitaValidator().Validate(command).IsValid.Should().BeTrue();
    }

    [TestCase(null)]
    [TestCase(0)]
    [TestCase(5)]
    [TestCase(365)]
    public void CreateTechnika_PlanningDaysMissingOrWithinAYear_IsValid(int? planningDays)
    {
        var command = new CreateTechnikaCommand("IMRT", null, planningDays, Aktivni: true, RequiresVerification: true);

        new CreateTechnikaValidator().Validate(command).IsValid.Should().BeTrue();
    }

    [TestCase(-1)]
    [TestCase(-5)]
    [TestCase(366)]
    public void CreateTechnika_PlanningDaysOutOfRange_ReportsThePlanningDays(int planningDays)
    {
        var command = new CreateTechnikaCommand("IMRT", null, planningDays, Aktivni: true, RequiresVerification: true);

        ValidationResult result = new CreateTechnikaValidator().Validate(command);

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be("PlanningDays");
    }

    [Test]
    public void UpdateTechnika_NameMissingAndPlanningDaysNegative_ReportsBoth()
    {
        var command = new UpdateTechnikaCommand(2, "", null, -1, Aktivni: true, RequiresVerification: false);

        ValidationResult result = new UpdateTechnikaValidator().Validate(command);

        result.Errors.Select(error => error.PropertyName).Should().BeEquivalentTo(["Name", "PlanningDays"]);
    }

    [TestCase(0)]
    [TestCase(-1)]
    public void UpdateUrychlovac_IdentifierNotPositive_ReportsTheIdentifier(int id)
    {
        ValidationResult result = new UpdateUrychlovacValidator().Validate(new UpdateUrychlovacCommand(id, "LU1", null, Aktivni: true));

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be("Id");
    }

    [Test]
    public void UpdateLokalita_IdentifierAndName_IsValid()
    {
        new UpdateLokalitaValidator().Validate(new UpdateLokalitaCommand(80, "hlava - mozek", null, Aktivni: false)).IsValid.Should().BeTrue();
    }

    [Test]
    public void UpdateLokalita_NameMissing_ReportsTheName()
    {
        ValidationResult result = new UpdateLokalitaValidator().Validate(new UpdateLokalitaCommand(80, " ", null, Aktivni: true));

        result.Errors.Should().ContainSingle().Which.PropertyName.Should().Be("Name");
    }
}
