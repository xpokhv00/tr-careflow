using System.Globalization;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Application.Tests.Domain;

[TestFixture]
public class SerieTests
{
    private const string DateFormat = "yyyy-MM-dd";

    [TestCase("2026-12-01", "2026-11-30", Description = "Tuesday start: Monday")]
    [TestCase("2026-12-02", "2026-12-01", Description = "Wednesday start: Tuesday")]
    [TestCase("2026-12-03", "2026-12-02", Description = "Thursday start: Wednesday")]
    [TestCase("2026-12-04", "2026-12-03", Description = "Friday start: Thursday")]
    [TestCase("2026-12-05", "2026-12-04", Description = "Saturday start: Friday")]
    public void OVS_TreatmentStartsAfterAWorkingDay_IsTheDayBefore(string treatmentStart, string expected)
    {
        var series = new Serie { ZahajeniDatum = Date(treatmentStart) };

        DateOnly? deadline = series.OVS;

        deadline.Should().Be(Date(expected));
    }

    [TestCase("2026-11-30", "2026-11-27", Description = "Monday start")]
    [TestCase("2026-12-06", "2026-12-04", Description = "Sunday start")]
    public void OVS_DayBeforeTreatmentStartIsAWeekendDay_IsThePreviousFriday(string treatmentStart, string expected)
    {
        var series = new Serie { ZahajeniDatum = Date(treatmentStart) };

        DateOnly? deadline = series.OVS;

        deadline.Should().Be(Date(expected));
    }

    [TestCase("2026-06-01", "2026-05-29", Description = "Monday 1 June: Friday of the previous month")]
    [TestCase("2027-01-01", "2026-12-31", Description = "Friday 1 January: Thursday of the previous year")]
    [TestCase("2028-03-01", "2028-02-29", Description = "Wednesday 1 March of a leap year: 29 February")]
    public void OVS_TreatmentStartsOnTheFirstDayOfAMonth_GoesBackAcrossTheBoundary(string treatmentStart, string expected)
    {
        var series = new Serie { ZahajeniDatum = Date(treatmentStart) };

        DateOnly? deadline = series.OVS;

        deadline.Should().Be(Date(expected));
    }

    [Test]
    public void OVS_TreatmentStartNotKnown_IsNotSet()
    {
        var series = new Serie { ZahajeniDatum = null };

        DateOnly? deadline = series.OVS;

        deadline.Should().BeNull();
    }

    private static DateOnly Date(string value) => DateOnly.ParseExact(value, DateFormat, CultureInfo.InvariantCulture);
}
