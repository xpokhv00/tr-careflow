using System.Globalization;
using System.Text.Json;
using RT_CareFlow.Application.DTOs;
using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Domain.Enums;
using RT_CareFlow.Domain.Events;
using RT_CareFlow.Infrastructure.Middleware;

namespace RT_CareFlow.Infrastructure.Tests.TestSupport;

/// <summary>
/// Factory methods for the entities of the application; every value a test does not care about gets a
/// realistic default. The entities are not saved: pass them to <see cref="TestDatabaseExtensions.SeedAsync"/>.
/// </summary>
internal static class TestData
{
    public const string BirthNumber = "9001011234";
    public const string OtherBirthNumber = "8552035678";
    public const string ImportSource = "ARIA";
    public const string ImportBatchName = "request-42";

    public static Pacient Patient(string birthNumber = BirthNumber, string lastName = "Novák", string firstName = "Jan") =>
        new() { RodneCislo = birthNumber, LastName = lastName, FirstName = firstName };

    public static Uzivatel Physicist(
        string lastName = "Fiala",
        string firstName = "Petr",
        string? email = "petr.fiala@nemocnice.example",
        bool isActive = true) =>
        new() { LastName = lastName, FirstName = firstName, Role = UzivatelRole.Fyzik, Email = email, Aktivni = isActive };

    public static Uzivatel Doctor(
        string lastName = "Dvořáková",
        string firstName = "Eva",
        string? email = "eva.dvorakova@nemocnice.example",
        bool isActive = true) =>
        new() { LastName = lastName, FirstName = firstName, Role = UzivatelRole.Lekar, Email = email, Aktivni = isActive };

    /// <param name="createdAt">Fixes the creation time, which the lists sort by; otherwise the save stamps the current time.</param>
    public static Serie Series(
        Pacient patient,
        string name = "C1",
        DateOnly? ctSimDate = null,
        Uzivatel? downloadedBy = null,
        DateTime? downloadedAt = null,
        Uzivatel? contouredBy = null,
        DateTime? contouredAt = null,
        DateOnly? treatmentStart = null,
        DateOnly? contoursDrawnOn = null,
        Uzivatel? plannedBy = null,
        DateTime? plannedAt = null,
        bool isArchived = false,
        bool isDeleted = false,
        string? note = null,
        DateTime? createdAt = null,
        Uzivatel? treatmentStartedBy = null,
        DateTime? treatmentStartRecordedAt = null)
    {
        var series = new Serie
        {
            Pacient = patient,
            Name = name,
            CtSimDatum = ctSimDate,
            StazeniUzivatel = downloadedBy,
            StazenoDatumCas = downloadedAt,
            KonturaceUzivatel = contouredBy,
            KonturaceDatumCas = contouredAt,
            ZahajeniDatum = treatmentStart,
            ZahajeniUzivatel = treatmentStartedBy,
            ZahajeniDatumCas = treatmentStartRecordedAt,
            ZakresleniDatum = contoursDrawnOn,
            PlanovaniUzivatel = plannedBy,
            PlanovaniDatumCas = plannedAt,
            Archivovano = isArchived,
            Odstraneno = isDeleted,
            Note = note,
        };
        if (createdAt.HasValue)
        {
            series.SetCreated(TestUsers.Operator, createdAt.Value);
        }

        return series;
    }

    public static Kurz Course(
        Serie series,
        string name = "C1.1",
        Lokalita? location = null,
        Technika? technique = null,
        Urychlovac? accelerator = null,
        bool isPlanned = false,
        bool isVerified = false,
        bool isActive = true,
        string? note = null) =>
        new()
        {
            Serie = series,
            Name = name,
            Lokalita = location,
            Technika = technique,
            Urychlovac = accelerator,
            Naplanovano = isPlanned,
            Overeno = isVerified,
            Aktivni = isActive,
            Note = note,
        };

    public static Lokalita Location(string name = "pánev - prostata", bool isActive = true, string? note = null) =>
        new() { Name = name, Aktivni = isActive, Note = note };

    public static Technika Technique(string name = "IMRT", int? planningDays = 5, bool isActive = true, bool requiresVerification = true) =>
        new() { Name = name, PlanningDays = planningDays, Aktivni = isActive, RequiresVerification = requiresVerification };

    public static Urychlovac Accelerator(string name = "LU1", bool isActive = true, string? note = "TrueBeam", string? externalId = null) =>
        new() { Name = name, Aktivni = isActive, Note = note, ExternalID = externalId };

    /// <summary>
    /// An appointment of the treatment-machine feed as the feed writer stores it: with the time in UTC and
    /// the machine named by its external identifier.
    /// </summary>
    /// <param name="utcTime">The scheduled time in UTC, as an ISO 8601 text such as <c>2026-11-10T06:00:00Z</c>.</param>
    public static LuAktivita Appointment(
        string utcTime,
        int patientId = 101,
        string activity = "2_Daily Treatment",
        string? status = "Open",
        string machineId = "TrueBeam_LU1",
        bool isFeedAppointment = true) =>
        new()
        {
            AppointmentDateTime = DateTime.Parse(utcTime, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal),
            ActivityName = activity,
            DimPatientID = patientId,
            AppointmentStatus = status,
            MachineId = machineId,
            IsAriaFeedAppointment = isFeedAppointment,
        };

    /// <summary>A queued notification about the assignment of an already saved worker to a step of an already saved series.</summary>
    public static OutboxZaznam Notification(
        Serie series,
        Uzivatel assignee,
        string step = "planovani",
        DateTime? queuedAt = null,
        int failedAttempts = 0,
        bool isDelivered = false)
    {
        DateTime queued = queuedAt ?? new DateTime(2026, 11, 27, 10, 5, 0, DateTimeKind.Utc);
        var assigned = new WorkflowStepAssignedEvent(
            step, series.SerieID, series.Pacient.RodneCislo, series.Name, assignee.UzivatelID, assignee.FullName, assignee.Role.ToString(), queued);
        return new OutboxZaznam
        {
            Action = step,
            Serie = series,
            Uzivatel = assignee,
            DatumCas = queued,
            Payload = JsonSerializer.Serialize(assigned),
            DeliveryAttempts = failedAttempts,
            Delivered = isDelivered,
        };
    }

    public static ApiKlic ApiKey(string rawKey, string systemName = ImportSource, bool isActive = true) =>
        new()
        {
            Name = systemName,
            KeyHash = ApiKeyMiddleware.HashKey(rawKey),
            Aktivni = isActive,
            VytvorenoDatumCas = new DateTime(2026, 11, 2, 9, 0, 0, DateTimeKind.Utc),
        };

    public static ImportDavka ImportBatch(
        ImportDavkaTyp type = ImportDavkaTyp.API,
        ImportDavkaStav state = ImportDavkaStav.Prijato,
        string? fileHash = null,
        DateTime? receivedAt = null,
        string batchName = ImportBatchName,
        string? error = null,
        string? fileAction = null) =>
        new()
        {
            Zdroj = ImportSource,
            Typ = type,
            DavkaID = batchName,
            HashSouboru = fileHash,
            PrijatoDatumCas = receivedAt ?? new DateTime(2026, 11, 27, 7, 45, 0, DateTimeKind.Utc),
            Stav = state,
            PocetZaznamu = 1,
            Chyba = error,
            SouborAkce = fileAction,
        };

    public static ImportZaznam ImportRow(
        ImportStav state = ImportStav.Prijato,
        string birthNumber = BirthNumber,
        string lastName = "Novák",
        string firstName = "Jan",
        string courseId = "C2.1",
        DateOnly? ctSimDate = null,
        int? batchId = null,
        DateTime? receivedAt = null,
        string? result = null) =>
        new()
        {
            Zdroj = ImportSource,
            DavkaID = ImportBatchName,
            ImportDavkaID = batchId,
            RodneCislo = birthNumber,
            LastName = lastName,
            FirstName = firstName,
            CourseId = courseId,
            CtSimDatum = ctSimDate,
            Stav = state,
            Vysledek = result,
            PrijatoDatumCas = receivedAt ?? new DateTime(2026, 11, 27, 7, 45, 0, DateTimeKind.Utc),
            Payload = JsonSerializer.Serialize(new ImportPacientItem(birthNumber, lastName, firstName, courseId, ctSimDate?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture))),
        };
}
