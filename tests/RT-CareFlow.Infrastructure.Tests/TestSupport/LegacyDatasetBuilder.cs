using RT_CareFlow.Application.LegacyMigration.Model;

namespace RT_CareFlow.Infrastructure.Tests.TestSupport;

/// <summary>Builds small legacy datasets; every value a test does not care about gets a realistic default.</summary>
internal sealed class LegacyDatasetBuilder
{
    /// <summary>Local (Europe/Prague, summer time) creation time used for every record unless stated otherwise.</summary>
    public static readonly DateTime CreatedAtLocal = new(2026, 8, 31, 14, 0, 25);

    private readonly List<LegacyCodebookItem> _accelerators = [];
    private readonly List<LegacyTechnique> _techniques = [];
    private readonly List<LegacyCodebookItem> _locations = [];
    private readonly List<LegacyStaffMember> _physicists = [];
    private readonly List<LegacyStaffMember> _doctors = [];
    private readonly List<LegacyPatient> _patients = [];
    private readonly List<LegacySeries> _series = [];
    private readonly List<LegacyCourse> _courses = [];

    public LegacyDatasetBuilder WithAccelerator(int id, string? name = "LU1", string? note = "TrueBeam", bool isActive = true)
    {
        _accelerators.Add(new LegacyCodebookItem(id, name, note, isActive, CreatedAtLocal));
        return this;
    }

    public LegacyDatasetBuilder WithTechnique(int id, string? name = "IMRT", int? planningDays = 5, bool requiresVerification = true)
    {
        _techniques.Add(new LegacyTechnique(id, name, null, planningDays, true, requiresVerification, CreatedAtLocal));
        return this;
    }

    public LegacyDatasetBuilder WithLocation(int id, string? name = "hlava - mozek")
    {
        _locations.Add(new LegacyCodebookItem(id, name, null, true, CreatedAtLocal));
        return this;
    }

    public LegacyDatasetBuilder WithPhysicist(int id, string? lastName = "K-anonym", string? firstName = "Pavel", bool isActive = true)
    {
        _physicists.Add(new LegacyStaffMember(id, lastName, firstName, isActive, CreatedAtLocal));
        return this;
    }

    public LegacyDatasetBuilder WithDoctor(int id, string? lastName = "B-anonym", string? firstName = "Lukáš", bool isActive = true)
    {
        _doctors.Add(new LegacyStaffMember(id, lastName, firstName, isActive, CreatedAtLocal));
        return this;
    }

    public LegacyDatasetBuilder WithPatient(int id, string? birthNumber = "1301112203", string? lastName = "Kowalski", string? firstName = "Zdeněk")
    {
        _patients.Add(new LegacyPatient(id, birthNumber, lastName, firstName, CreatedAtLocal));
        return this;
    }

    public LegacyDatasetBuilder WithSeries(
        int id,
        int? patientId,
        string? name = "C1",
        int? downloadedById = null,
        int? contouredById = null,
        int? plannedById = null,
        DateTime? downloadedAtLocal = null,
        DateOnly? treatmentStartDate = null,
        DateOnly? ctSimulationDate = null,
        bool isArchived = false,
        string? note = null)
    {
        _series.Add(new LegacySeries(
            id,
            patientId,
            name,
            ctSimulationDate,
            downloadedById,
            downloadedAtLocal,
            contouredById,
            ContouredAtLocal: null,
            treatmentStartDate,
            ContouringDate: null,
            plannedById,
            PlannedAtLocal: null,
            isArchived,
            IsDeleted: false,
            note,
            CreatedAtLocal));
        return this;
    }

    public LegacyDatasetBuilder WithCourse(
        int id,
        int? seriesId,
        string? name = "C1.1",
        int? locationId = null,
        int? techniqueId = null,
        int? acceleratorId = null,
        bool isPlanned = false)
    {
        _courses.Add(new LegacyCourse(id, seriesId, name, locationId, techniqueId, acceleratorId, isPlanned, false, true, null, CreatedAtLocal));
        return this;
    }

    public LegacyDataset Build() => new(
        [.. _accelerators],
        [.. _techniques],
        [.. _locations],
        [.. _physicists],
        [.. _doctors],
        [.. _patients],
        [.. _series],
        [.. _courses]);
}
