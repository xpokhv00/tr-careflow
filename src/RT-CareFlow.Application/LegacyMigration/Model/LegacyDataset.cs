namespace RT_CareFlow.Application.LegacyMigration.Model;

/// <summary>
/// The complete content of the legacy system, normalised to one shape regardless of the format it arrived in.
/// </summary>
/// <param name="Accelerators">Treatment machines.</param>
/// <param name="Techniques">Irradiation techniques.</param>
/// <param name="Locations">Anatomical locations.</param>
/// <param name="Physicists">Physicists; they download and plan series.</param>
/// <param name="Doctors">Doctors; they contour series.</param>
/// <param name="Patients">Patients, one per birth number.</param>
/// <param name="Series">Treatment series of the patients.</param>
/// <param name="Courses">Courses of the series.</param>
public sealed record LegacyDataset(
    IReadOnlyList<LegacyCodebookItem> Accelerators,
    IReadOnlyList<LegacyTechnique> Techniques,
    IReadOnlyList<LegacyCodebookItem> Locations,
    IReadOnlyList<LegacyStaffMember> Physicists,
    IReadOnlyList<LegacyStaffMember> Doctors,
    IReadOnlyList<LegacyPatient> Patients,
    IReadOnlyList<LegacySeries> Series,
    IReadOnlyList<LegacyCourse> Courses);

/// <summary>A codebook entry of the legacy system (accelerator or location).</summary>
/// <param name="Id">Identifier in the legacy system.</param>
/// <param name="Name">Display name.</param>
/// <param name="Note">Optional note.</param>
/// <param name="IsActive">Whether the entry can still be selected.</param>
/// <param name="CreatedAtLocal">Creation time in the legacy system's local time zone.</param>
public sealed record LegacyCodebookItem(int Id, string? Name, string? Note, bool IsActive, DateTime? CreatedAtLocal);

/// <summary>An irradiation technique of the legacy system.</summary>
/// <param name="Id">Identifier in the legacy system.</param>
/// <param name="Name">Display name.</param>
/// <param name="Note">Optional note.</param>
/// <param name="PlanningDays">Typical number of days needed for planning.</param>
/// <param name="IsActive">Whether the technique can still be selected.</param>
/// <param name="RequiresVerification">Whether plans made with the technique must be verified.</param>
/// <param name="CreatedAtLocal">Creation time in the legacy system's local time zone.</param>
public sealed record LegacyTechnique(
    int Id,
    string? Name,
    string? Note,
    int? PlanningDays,
    bool IsActive,
    bool RequiresVerification,
    DateTime? CreatedAtLocal);

/// <summary>A physicist or a doctor of the legacy system.</summary>
/// <param name="Id">Identifier in the legacy system; unique only within physicists or within doctors.</param>
/// <param name="LastName">Family name.</param>
/// <param name="FirstName">Given name.</param>
/// <param name="IsActive">Whether the person still works at the department.</param>
/// <param name="CreatedAtLocal">Creation time in the legacy system's local time zone.</param>
public sealed record LegacyStaffMember(int Id, string? LastName, string? FirstName, bool IsActive, DateTime? CreatedAtLocal);

/// <summary>A patient of the legacy system.</summary>
/// <param name="Id">Identifier in the legacy system.</param>
/// <param name="BirthNumber">National birth number (rodné číslo) as stored in the legacy system.</param>
/// <param name="LastName">Family name.</param>
/// <param name="FirstName">Given name.</param>
/// <param name="CreatedAtLocal">Creation time in the legacy system's local time zone.</param>
public sealed record LegacyPatient(int Id, string? BirthNumber, string? LastName, string? FirstName, DateTime? CreatedAtLocal);

/// <summary>A treatment series of the legacy system.</summary>
/// <param name="Id">Identifier in the legacy system.</param>
/// <param name="PatientId">Legacy identifier of the patient.</param>
/// <param name="Name">Series name, for example <c>C1</c>.</param>
/// <param name="CtSimulationDate">Date of the CT simulation.</param>
/// <param name="DownloadedById">Legacy identifier of the physicist who downloaded the series.</param>
/// <param name="DownloadedAtLocal">When the series was downloaded, if the legacy system knows it.</param>
/// <param name="ContouredById">Legacy identifier of the doctor who contoured the series.</param>
/// <param name="ContouredAtLocal">When the series was contoured, if the legacy system knows it.</param>
/// <param name="TreatmentStartDate">Planned start of the treatment.</param>
/// <param name="ContouringDate">Date the contours were drawn.</param>
/// <param name="PlannedById">Legacy identifier of the physicist who planned the series.</param>
/// <param name="PlannedAtLocal">When the series was planned, if the legacy system knows it.</param>
/// <param name="IsArchived">Whether the series is archived.</param>
/// <param name="IsDeleted">Whether the series is soft-deleted.</param>
/// <param name="Note">Free-text note.</param>
/// <param name="CreatedAtLocal">Creation time in the legacy system's local time zone.</param>
public sealed record LegacySeries(
    int Id,
    int? PatientId,
    string? Name,
    DateOnly? CtSimulationDate,
    int? DownloadedById,
    DateTime? DownloadedAtLocal,
    int? ContouredById,
    DateTime? ContouredAtLocal,
    DateOnly? TreatmentStartDate,
    DateOnly? ContouringDate,
    int? PlannedById,
    DateTime? PlannedAtLocal,
    bool IsArchived,
    bool IsDeleted,
    string? Note,
    DateTime? CreatedAtLocal);

/// <summary>A course of a treatment series in the legacy system.</summary>
/// <param name="Id">Identifier in the legacy system.</param>
/// <param name="SeriesId">Legacy identifier of the series.</param>
/// <param name="Name">Course name, for example <c>C1.1</c>.</param>
/// <param name="LocationId">Legacy identifier of the anatomical location.</param>
/// <param name="TechniqueId">Legacy identifier of the technique.</param>
/// <param name="AcceleratorId">Legacy identifier of the accelerator.</param>
/// <param name="IsPlanned">Whether the plan is finished.</param>
/// <param name="IsVerified">Whether the plan is verified.</param>
/// <param name="IsActive">Whether the course is active (not removed).</param>
/// <param name="Note">Free-text note.</param>
/// <param name="CreatedAtLocal">Creation time in the legacy system's local time zone.</param>
public sealed record LegacyCourse(
    int Id,
    int? SeriesId,
    string? Name,
    int? LocationId,
    int? TechniqueId,
    int? AcceleratorId,
    bool IsPlanned,
    bool IsVerified,
    bool IsActive,
    string? Note,
    DateTime? CreatedAtLocal);
