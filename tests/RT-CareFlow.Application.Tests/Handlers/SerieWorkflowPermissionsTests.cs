using RT_CareFlow.Application.Common.Exceptions;
using RT_CareFlow.Application.Handlers;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Interfaces;

namespace RT_CareFlow.Application.Tests.Handlers;

[TestFixture]
public class SerieWorkflowPermissionsTests
{
    private const string PhysicistOnlyMessage = "Stažení a plánování může měnit pouze fyzik.";
    private const string DoctorOnlyMessage = "Zakreslení může měnit pouze lékař.";

    private Mock<ICurrentUserService> _user = null!;

    [SetUp]
    public void SetUp() => _user = new Mock<ICurrentUserService>();

    [Test]
    public void Demand_NothingChanged_AllowsAUserWithoutAnyRole()
    {
        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged: false, doctorStageChanged: false);

        demand.Should().NotThrow();
        _user.Verify(user => user.IsInRole(It.IsAny<UzivatelRole>()), Times.Never());
    }

    [Test]
    public void Demand_PhysicistStagesChangedByAPhysicist_Allows()
    {
        SignInAs(UzivatelRole.Fyzik);

        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged: true, doctorStageChanged: false);

        demand.Should().NotThrow();
    }

    [Test]
    public void Demand_PhysicistStagesChangedByADoctor_IsForbidden()
    {
        SignInAs(UzivatelRole.Lekar);

        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged: true, doctorStageChanged: false);

        demand.Should().Throw<ForbiddenException>().WithMessage(PhysicistOnlyMessage);
    }

    [Test]
    public void Demand_DoctorStageChangedByADoctor_Allows()
    {
        SignInAs(UzivatelRole.Lekar);

        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged: false, doctorStageChanged: true);

        demand.Should().NotThrow();
    }

    [Test]
    public void Demand_DoctorStageChangedByAPhysicist_IsForbidden()
    {
        SignInAs(UzivatelRole.Fyzik);

        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged: false, doctorStageChanged: true);

        demand.Should().Throw<ForbiddenException>().WithMessage(DoctorOnlyMessage);
    }

    [TestCase(true, false, PhysicistOnlyMessage)]
    [TestCase(false, true, DoctorOnlyMessage)]
    public void Demand_StageChangedByAUserWithoutRole_IsForbidden(bool physicistStagesChanged, bool doctorStageChanged, string expectedMessage)
    {
        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged, doctorStageChanged);

        demand.Should().Throw<ForbiddenException>().WithMessage(expectedMessage);
    }

    [TestCase(UzivatelRole.Fyzik, DoctorOnlyMessage)]
    [TestCase(UzivatelRole.Lekar, PhysicistOnlyMessage)]
    public void Demand_StagesOfBothRolesChangedByAUserWithOneRole_IsForbiddenForTheOtherRole(UzivatelRole role, string expectedMessage)
    {
        SignInAs(role);

        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged: true, doctorStageChanged: true);

        demand.Should().Throw<ForbiddenException>().WithMessage(expectedMessage);
    }

    [Test]
    public void Demand_StagesOfBothRolesChangedByAUserWithBothRoles_Allows()
    {
        SignInAs(UzivatelRole.Fyzik);
        SignInAs(UzivatelRole.Lekar);

        Action demand = () => SerieWorkflowPermissions.Demand(_user.Object, physicistStagesChanged: true, doctorStageChanged: true);

        demand.Should().NotThrow();
    }

    private void SignInAs(UzivatelRole role) => _user.Setup(user => user.IsInRole(role)).Returns(true);
}
