using RT_CareFlow.Application.Common;

namespace RT_CareFlow.Application.Tests.Common;

[TestFixture]
public class LuActivityCatalogTests
{
    [TestCase("Completed")]
    [TestCase("In Progress")]
    [TestCase("Open")]
    public void IsStatus_StatusOfTheFeed_IsAccepted(string status)
    {
        bool accepted = LuActivityCatalog.IsStatus(status);

        accepted.Should().BeTrue();
    }

    [TestCase("Cancelled")]
    [TestCase("Pt. CompltFinish")]
    [TestCase("completed", Description = "the letter case matters")]
    [TestCase("InProgress")]
    [TestCase("Open ")]
    [TestCase("")]
    [TestCase(null)]
    public void IsStatus_AnyOtherValue_IsRefused(string? status)
    {
        bool accepted = LuActivityCatalog.IsStatus(status);

        accepted.Should().BeFalse();
    }

    [TestCase("0_New Start CT")]
    [TestCase("1_New Start")]
    public void IsNewSetup_NewStartActivity_IsANewSetup(string activity)
    {
        bool isNewSetup = LuActivityCatalog.IsNewSetup(activity);

        isNewSetup.Should().BeTrue();
    }

    [Test]
    public void IsPediatric_TreatmentOfChildren_IsPediatric()
    {
        bool isPediatric = LuActivityCatalog.IsPediatric("8_ RT DETI");

        isPediatric.Should().BeTrue();
    }

    [Test]
    public void IsPediatric_NameWithoutTheSpaceOfTheCodebook_IsRefused()
    {
        bool isPediatric = LuActivityCatalog.IsPediatric("8_RT DETI");

        isPediatric.Should().BeFalse();
    }

    [TestCase("10_SBRT")]
    [TestCase("10_STX")]
    [TestCase("11_STX hlava")]
    public void IsStereotactic_StereotacticActivity_IsStereotactic(string activity)
    {
        bool isStereotactic = LuActivityCatalog.IsStereotactic(activity);

        isStereotactic.Should().BeTrue();
    }

    [TestCase("0_New Start CT")]
    [TestCase("1_New Start")]
    [TestCase("10_SBRT")]
    [TestCase("10_STX")]
    [TestCase("11_STX hlava")]
    [TestCase("2_Daily Treatment")]
    [TestCase("3_Boost Treatment")]
    [TestCase("4_ZMENA KURZU")]
    [TestCase("5_NESTANDARDNI FRAKCIONACE")]
    [TestCase("8_ RT DETI")]
    [TestCase("9_PREPLANOVANY PAC.")]
    [TestCase("90_TBI")]
    public void IsTreatment_EveryTreatmentOfTheCodebook_IsATreatmentAndAnAcceptedActivity(string activity)
    {
        bool isTreatment = LuActivityCatalog.IsTreatment(activity);
        bool isActivity = LuActivityCatalog.IsActivity(activity);

        isTreatment.Should().BeTrue();
        isActivity.Should().BeTrue();
    }

    [TestCase("2_Daily Treatment")]
    [TestCase("3_Boost Treatment")]
    [TestCase("4_ZMENA KURZU")]
    [TestCase("5_NESTANDARDNI FRAKCIONACE")]
    [TestCase("9_PREPLANOVANY PAC.")]
    [TestCase("90_TBI")]
    public void IsTreatment_OrdinaryTreatment_BelongsToNoSpecialGroup(string activity)
    {
        bool[] specialGroups =
        [
            LuActivityCatalog.IsNewSetup(activity),
            LuActivityCatalog.IsPediatric(activity),
            LuActivityCatalog.IsStereotactic(activity),
        ];

        specialGroups.Should().AllBeEquivalentTo(false);
    }

    [TestCase("Patient On Break")]
    [TestCase("Service")]
    public void IsActivity_ActivityThatTreatsNobody_IsAcceptedButIsNotATreatment(string activity)
    {
        bool isActivity = LuActivityCatalog.IsActivity(activity);
        bool isTreatment = LuActivityCatalog.IsTreatment(activity);

        isActivity.Should().BeTrue();
        isTreatment.Should().BeFalse();
    }

    [TestCase("Overeni")]
    [TestCase("RT Treatment")]
    [TestCase("2_daily treatment", Description = "the letter case matters")]
    [TestCase("2_Daily Treatment ", Description = "a trailing space makes another name")]
    [TestCase("service")]
    [TestCase("")]
    [TestCase(null)]
    public void IsActivity_NameOutsideTheCodebook_IsRefusedByEveryGroup(string? activity)
    {
        bool[] groups =
        [
            LuActivityCatalog.IsActivity(activity),
            LuActivityCatalog.IsTreatment(activity),
            LuActivityCatalog.IsNewSetup(activity),
            LuActivityCatalog.IsPediatric(activity),
            LuActivityCatalog.IsStereotactic(activity),
        ];

        groups.Should().AllBeEquivalentTo(false);
    }

    [Test]
    public void Completed_Constant_IsAStatusOfTheFeed()
    {
        bool accepted = LuActivityCatalog.IsStatus(LuActivityCatalog.Completed);

        accepted.Should().BeTrue();
    }

    [Test]
    public void PatientOnBreak_Constant_IsAnActivityOfTheCodebook()
    {
        bool accepted = LuActivityCatalog.IsActivity(LuActivityCatalog.PatientOnBreak);

        accepted.Should().BeTrue();
    }
}
