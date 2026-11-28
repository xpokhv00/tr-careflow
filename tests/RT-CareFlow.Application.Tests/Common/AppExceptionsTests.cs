using FluentValidation.Results;
using RT_CareFlow.Application.Common.Exceptions;

namespace RT_CareFlow.Application.Tests.Common;

[TestFixture]
public class AppExceptionsTests
{
    [Test]
    public void ValidationException_FailuresOfSeveralProperties_GroupsTheMessagesByProperty()
    {
        ValidationFailure[] failures =
        [
            new("Name", "'Name' must not be empty."),
            new("PacientId", "'Pacient Id' must be greater than '0'."),
            new("Name", "The length of 'Name' must be 255 characters or fewer."),
        ];

        var exception = new ValidationException(failures);

        exception.Errors.Should().BeEquivalentTo(new Dictionary<string, string[]>
        {
            ["Name"] = ["'Name' must not be empty.", "The length of 'Name' must be 255 characters or fewer."],
            ["PacientId"] = ["'Pacient Id' must be greater than '0'."],
        });
    }

    [Test]
    public void ValidationException_NoFailures_HasNoErrors()
    {
        var exception = new ValidationException([]);

        exception.Errors.Should().BeEmpty();
        exception.Message.Should().Be("One or more validation failures occurred.");
    }

    [Test]
    public void ValidationException_FailuresMissing_Throws()
    {
        Action create = () => _ = new ValidationException(null!);

        create.Should().Throw<ArgumentNullException>();
    }

    [Test]
    public void NotFoundException_EntityNameAndKey_AreNamedInTheMessage()
    {
        var exception = new NotFoundException("Serie", 38382);

        exception.Message.Should().Be("Entity \"Serie\" with key 38382 was not found.");
    }

    [Test]
    public void ForbiddenException_Reason_IsTheMessage()
    {
        var exception = new ForbiddenException("Zakreslení může měnit pouze lékař.");

        exception.Message.Should().Be("Zakreslení může měnit pouze lékař.");
    }

    [Test]
    public void PatientLockedException_LockHeldBySomebody_NamesTheHolder()
    {
        var exception = new PatientLockedException("Dvořáková Eva");

        exception.Holder.Should().Be("Dvořáková Eva");
        exception.Message.Should().Be("Pacienta právě upravuje Dvořáková Eva.");
    }

    [Test]
    public void PatientLockedException_NoHolder_SaysThatTheLockExpired()
    {
        var exception = new PatientLockedException();

        exception.Holder.Should().BeNull();
        exception.Message.Should().Be("Platnost zámku vypršela. Otevřete úpravy znovu.");
    }
}
