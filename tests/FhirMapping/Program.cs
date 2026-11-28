using RT_CareFlow.Domain.Entities;
using RT_CareFlow.Infrastructure.Fhir;

var codec = new ClinicalResourceCodec("mapping-check");
var patient = new Pacient { PacientID = 23, FirstName = "Jiří", LastName = "Šťastný", RodneCislo = "9001011234" };
var series = new Serie { SerieID = 29, PacientID = 23, Name = "Ozáření", CtSimDatum = new DateOnly(2026, 11, 28), Archivovano = true };
var course = new Kurz { KurzID = 37, SerieID = 29, Name = "Příprava", Naplanovano = true, UrychlovacID = 17, PocetFrakci = 12 };
var appointment = new LuAktivita
{
    LuAktivitaID = 41, DimPatientID = 107, ActivityName = "Ověření", MachineId = "LU1", IsAriaFeedAppointment = true,
    AppointmentDateTime = DateTime.Parse("2026-11-28T12:34:56.1234567Z", null, System.Globalization.DateTimeStyles.RoundtripKind),
    AppointmentStatus = "Open"
};

var patientResource = codec.Encode(patient);
Require(patientResource["resourceType"]!.GetValue<string>() == "Patient", "patient uses the R4 Patient resource");
Require(codec.Decode(patientResource) is Pacient p && p.LastName == "Šťastný" && p.RodneCislo == "9001011234", "patient identity survives Unicode encoding");
var seriesResource = codec.Encode(series);
Require(seriesResource["subject"]!["reference"]!.GetValue<string>() == "Patient/mapping-check-patient-23", "series references the correct patient");
Require(codec.Decode(seriesResource) is Serie s && s.CtSimDatum == series.CtSimDatum && s.Archivovano, "series fields round-trip");
var courseResource = codec.Encode(course, series.PacientID);
Require(courseResource["basedOn"]![0]!["reference"]!.GetValue<string>() == "CarePlan/mapping-check-series-29", "course belongs to its series");
Require(codec.Decode(courseResource) is Kurz k && k.UrychlovacID == 17 && k.Naplanovano && k.LokalitaID is null && k.PocetFrakci == 12,
    "optional course fields and prescribed fractions round-trip");
Require(codec.Decode(codec.Encode(appointment)) is LuAktivita a && a.DimPatientID == 107 && a.AppointmentDateTime == appointment.AppointmentDateTime, "unlinked ARIA appointment survives without guessing a patient");
Console.WriteLine("FHIR mapping checks passed");

if (Environment.GetEnvironmentVariable("RTCAREFLOW_TEST_FHIR") == "1")
{
    var liveCodec = new ClinicalResourceCodec("mapping-" + Guid.NewGuid().ToString("N")[..12]);
    using var http = new HttpClient();
    var client = new FhirClient(http, new FhirOptions());
    var records = new object[] { patient, series, course, appointment };
    var created = records.Select(entity => new FhirChange("PUT", liveCodec.Endpoint(entity), liveCodec.Encode(entity, patient.PacientID))).ToArray();
    await client.ApplyAsync(created, default);
    try
    {
        foreach (var entity in records)
        {
            var payload = await client.ReadAsync(liveCodec.Endpoint(entity), default);
            Require(payload is not null && FhirClient.Version(payload) is not null, "IRIS stores a versioned clinical resource");
            Require(ClinicalResourceCodec.ResourceTypes.Contains(payload!["resourceType"]!.GetValue<string>()), "IRIS returns the right FHIR type");
            _ = liveCodec.Decode(payload);
        }
        var patients = await client.SearchAsync("Patient", liveCodec.Dataset, default);
        Require(patients.Count == 1, "dataset search only returns its own patient");
        var endpoint = liveCodec.Endpoint(patient);
        var original = patients[0];
        patient.FirstName = "Jana";
        var replacement = liveCodec.Encode(patient);
        await client.ApplyAsync([new FhirChange("PUT", endpoint, replacement, FhirClient.Version(original))], default);
        try
        {
            await client.ApplyAsync([new FhirChange("PUT", endpoint, original, FhirClient.Version(original))], default);
            throw new Exception("IRIS accepted a stale FHIR version");
        }
        catch (FhirRequestException error) when (error.StatusCode is System.Net.HttpStatusCode.PreconditionFailed or System.Net.HttpStatusCode.Conflict)
        {
        }
        Require(await client.ReadAsync(endpoint, default) is { } updated && FhirClient.HasSameContent(updated, replacement), "an old edit did not overwrite the newer record");
        Console.WriteLine("Live IRIS transaction, scoped search, and version conflict checks passed");
    }
    finally
    {
        await client.ApplyAsync(created.Reverse().Select(change => new FhirChange("DELETE", change.Endpoint, null)).ToArray(), default);
    }
}

static void Require(bool condition, string description)
{
    if (!condition)
        throw new Exception(description);
}
