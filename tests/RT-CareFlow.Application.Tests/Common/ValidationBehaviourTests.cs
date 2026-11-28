using FluentValidation;
using FluentValidation.Results;
using RT_CareFlow.Application.Commands;
using RT_CareFlow.Application.Common;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Application.Validators;
using ValidationException = RT_CareFlow.Application.Common.Exceptions.ValidationException;

namespace RT_CareFlow.Application.Tests.Common;

[TestFixture]
public class ValidationBehaviourTests
{
    private static readonly CreatePacientCommand s_validCommand = new("9001011234", "Novák", "Jan");
    private static readonly CreatePacientCommand s_invalidCommand = new("90010112ab", "", "Jan");
    private static readonly PacientDto s_handlerResult = new(
        38382, "Novák", "Jan", "Novák Jan", "operator", new DateTime(2026, 11, 28, 9, 30, 0, DateTimeKind.Utc), null, null);

    private int _handlerCalls;

    [SetUp]
    public void SetUp() => _handlerCalls = 0;

    [Test]
    public async Task Handle_NoValidatorRegistered_PassesTheRequestToTheHandler()
    {
        var behaviour = new ValidationBehaviour<CreatePacientCommand, PacientDto>([]);

        PacientDto result = await behaviour.Handle(s_invalidCommand, Handler, CancellationToken.None);

        result.Should().Be(s_handlerResult);
        _handlerCalls.Should().Be(1);
    }

    [Test]
    public async Task Handle_ValidRequest_ReturnsTheResultOfTheHandler()
    {
        var behaviour = new ValidationBehaviour<CreatePacientCommand, PacientDto>([new CreatePacientValidator()]);

        PacientDto result = await behaviour.Handle(s_validCommand, Handler, CancellationToken.None);

        result.Should().Be(s_handlerResult);
        _handlerCalls.Should().Be(1);
    }

    [Test]
    public async Task Handle_InvalidRequest_ThrowsAndNeverReachesTheHandler()
    {
        var behaviour = new ValidationBehaviour<CreatePacientCommand, PacientDto>([new CreatePacientValidator()]);

        Func<Task> handle = () => behaviour.Handle(s_invalidCommand, Handler, CancellationToken.None);

        await handle.Should().ThrowAsync<ValidationException>();
        _handlerCalls.Should().Be(0);
    }

    [Test]
    public async Task Handle_InvalidRequest_ReportsTheMessagesGroupedByProperty()
    {
        var behaviour = new ValidationBehaviour<CreatePacientCommand, PacientDto>([new CreatePacientValidator()]);

        Func<Task> handle = () => behaviour.Handle(s_invalidCommand, Handler, CancellationToken.None);

        ValidationException exception = (await handle.Should().ThrowAsync<ValidationException>()).Which;
        exception.Errors.Keys.Should().BeEquivalentTo(nameof(CreatePacientCommand.RodneCislo), nameof(CreatePacientCommand.LastName));
        exception.Errors[nameof(CreatePacientCommand.RodneCislo)].Should().Equal("Rodné číslo musí mít 10 číslic.");
    }

    [Test]
    public async Task Handle_SeveralValidators_RunsEachOnceAndCollectsTheFailuresOfAll()
    {
        Mock<IValidator<CreatePacientCommand>> duplicateCheck = ValidatorReturning(
            new ValidationFailure(nameof(CreatePacientCommand.RodneCislo), "Pacient s tímto rodným číslem již existuje"));
        Mock<IValidator<CreatePacientCommand>> formatCheck = ValidatorReturning(
            new ValidationFailure(nameof(CreatePacientCommand.RodneCislo), "Rodné číslo neodpovídá datu narození"),
            new ValidationFailure(nameof(CreatePacientCommand.LastName), "Příjmení obsahuje nepovolené znaky"));
        var behaviour = new ValidationBehaviour<CreatePacientCommand, PacientDto>([duplicateCheck.Object, formatCheck.Object]);

        Func<Task> handle = () => behaviour.Handle(s_validCommand, Handler, CancellationToken.None);

        ValidationException exception = (await handle.Should().ThrowAsync<ValidationException>()).Which;
        exception.Errors[nameof(CreatePacientCommand.RodneCislo)].Should().Equal(
            "Pacient s tímto rodným číslem již existuje", "Rodné číslo neodpovídá datu narození");
        exception.Errors[nameof(CreatePacientCommand.LastName)].Should().Equal("Příjmení obsahuje nepovolené znaky");
        duplicateCheck.Verify(validator => validator.Validate(It.IsAny<IValidationContext>()), Times.Once());
        formatCheck.Verify(validator => validator.Validate(It.IsAny<IValidationContext>()), Times.Once());
    }

    [Test]
    public async Task Handle_ValidatorWithoutFailures_ReceivesTheRequestItself()
    {
        Mock<IValidator<CreatePacientCommand>> validator = ValidatorReturning();
        var behaviour = new ValidationBehaviour<CreatePacientCommand, PacientDto>([validator.Object]);

        await behaviour.Handle(s_validCommand, Handler, CancellationToken.None);

        validator.Verify(
            mock => mock.Validate(It.Is<IValidationContext>(context => ReferenceEquals(context.InstanceToValidate, s_validCommand))),
            Times.Once());
        _handlerCalls.Should().Be(1);
    }

    [Test]
    public void Constructor_NoValidatorCollection_Throws()
    {
        Action create = () => _ = new ValidationBehaviour<CreatePacientCommand, PacientDto>(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    private static Mock<IValidator<CreatePacientCommand>> ValidatorReturning(params ValidationFailure[] failures)
    {
        var validator = new Mock<IValidator<CreatePacientCommand>>();
        validator
            .Setup(mock => mock.Validate(It.IsAny<IValidationContext>()))
            .Returns(new ValidationResult(failures));
        return validator;
    }

    private Task<PacientDto> Handler()
    {
        _handlerCalls++;
        return Task.FromResult(s_handlerResult);
    }
}
