using System.Globalization;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Nodes;
using RT_CareFlow.Domain.Entities;

namespace RT_CareFlow.Infrastructure.Fhir;

public sealed class ClinicalResourceCodec
{
    public const string DatasetSystem = "urn:rt-careflow:dataset";
    public const string IdentifierSystem = "urn:rt-careflow:record-id";
    public const string NationalIdSystem = "urn:rt-careflow:rodne-cislo";
    public const string ExtensionBase = "https://rt-careflow.example/fhir/StructureDefinition/";
    private static readonly string[] AuditFields =
        [nameof(AuditableEntity.VytvorenoKym), nameof(AuditableEntity.VytvorenoDatumCas),
         nameof(AuditableEntity.ZmenenoKym), nameof(AuditableEntity.ZmenenoDatumCas)];

    private static readonly Dictionary<Type, ResourceMap> Maps = new()
    {
        [typeof(Pacient)] = new("Patient", "patient", nameof(Pacient.PacientID), AuditFields),
        [typeof(Serie)] = new("CarePlan", "series", nameof(Serie.SerieID),
            [.. AuditFields, nameof(Serie.CtSimDatum), nameof(Serie.StazeniUzivatelID), nameof(Serie.StazenoDatumCas),
             nameof(Serie.KonturaceUzivatelID), nameof(Serie.KonturaceDatumCas), nameof(Serie.ZahajeniDatum),
             nameof(Serie.ZahajeniUzivatelID), nameof(Serie.ZahajeniDatumCas), nameof(Serie.ZakresleniDatum),
             nameof(Serie.PlanovaniUzivatelID), nameof(Serie.PlanovaniDatumCas), nameof(Serie.Archivovano),
             nameof(Serie.Odstraneno)]),
        [typeof(Kurz)] = new("ServiceRequest", "course", nameof(Kurz.KurzID),
            [.. AuditFields, nameof(Kurz.LokalitaID), nameof(Kurz.TechnikaID), nameof(Kurz.UrychlovacID),
             nameof(Kurz.Naplanovano), nameof(Kurz.Overeno), nameof(Kurz.PocetFrakci), nameof(Kurz.Aktivni)]),
        [typeof(LuAktivita)] = new("Appointment", "appointment", nameof(LuAktivita.LuAktivitaID),
            [nameof(LuAktivita.ActivityStartDateTime), nameof(LuAktivita.ActivityEndDateTime),
             nameof(LuAktivita.PatientFirstName), nameof(LuAktivita.AppointmentStatus),
             nameof(LuAktivita.IsAriaFeedAppointment), nameof(LuAktivita.OncologistSer),
             nameof(LuAktivita.VytvorenoDatumCas)])
    };

    public static IReadOnlyList<string> ResourceTypes { get; } = Maps.Values.Select(map => map.Type).ToArray();
    public string Dataset { get; }

    public ClinicalResourceCodec(string dataset)
    {
        if (dataset.Length is < 1 or > 40 || dataset.Any(ch => !char.IsAsciiLetterOrDigit(ch) && ch != '-'))
            throw new ArgumentException("FHIR dataset must contain 1 to 40 letters, digits, or hyphens.", nameof(dataset));
        Dataset = dataset;
    }

    public bool Handles(Type entityType) => Maps.ContainsKey(entityType);

    internal (Type Type, int Id) EntityKey(string endpoint)
    {
        var parts = endpoint.Split('/', 2);
        var (type, map) = Maps.Single(pair => pair.Value.Type == parts[0]);
        return (type, Id(map, parts[1]));
    }

    internal static bool MatchesMappedFields(JsonObject? current, JsonObject desired) =>
        current is not null && FhirClient.HasSameContent(current, MergeMappedFields(current, desired));

    internal static JsonObject MergeMappedFields(JsonObject current, JsonObject desired)
    {
        var merged = current.DeepClone().AsObject();
        var meta = merged["meta"]!.AsObject();
        meta.Remove("versionId");
        meta.Remove("lastUpdated");
        ReplaceOwnedEntries(meta, desired["meta"]!.AsObject(), "tag", item => (string?)item["system"] == DatasetSystem);
        ReplaceOwnedEntries(merged, desired, "identifier", item => (string?)item["system"] is IdentifierSystem or NationalIdSystem);
        ReplaceOwnedEntries(merged, desired, "extension", item => ((string?)item["url"])?.StartsWith(ExtensionBase, StringComparison.Ordinal) == true);
        var fields = (string?)desired["resourceType"] switch
        {
            "Patient" => Array.Empty<string>(),
            "CarePlan" => ["title", "status", "intent", "subject"],
            "ServiceRequest" => ["status", "intent", "subject"],
            "Appointment" => ["description", "status", "start", "end"],
            _ => throw new FormatException("Unsupported RT-CareFlow resource type.")
        };
        foreach (var field in fields)
        {
            if (desired[field] is { } value)
                merged[field] = value.DeepClone();
            else
                merged.Remove(field);
        }
        switch ((string?)desired["resourceType"])
        {
            case "Patient":
                MergePatientName(merged, desired);
                break;
            case "CarePlan":
                MergeFirstEntry(merged, desired, "note", "text");
                break;
            case "ServiceRequest":
                if (merged["code"] is JsonObject code)
                    code["text"] = desired["code"]?["text"]?.DeepClone();
                else
                    merged["code"] = desired["code"]?.DeepClone();
                MergeFirstEntry(merged, desired, "note", "text");
                ReplaceOwnedEntries(merged, desired, "basedOn", item => ((string?)item["reference"])?.StartsWith("CarePlan/", StringComparison.Ordinal) == true);
                break;
            case "Appointment":
                MergeFirstEntry(merged, desired, "requestedPeriod", "start");
                ReplaceOwnedEntries(merged, desired, "participant", item =>
                    (string?)item["actor"]?["identifier"]?["system"] is "urn:aria:dim-patient-id" or "urn:rt-careflow:machine-id");
                break;
        }
        return merged;
    }

    private static void MergePatientName(JsonObject resource, JsonObject desired)
    {
        var intended = Name(desired)!;
        var existing = Name(resource);
        if (existing is null)
        {
            resource["name"] = desired["name"]?.DeepClone();
            return;
        }
        existing["family"] = intended["family"]?.DeepClone();
        var given = intended["given"]?.AsArray().FirstOrDefault()?.DeepClone();
        if (existing["given"] is JsonArray { Count: > 0 } names)
            names[0] = given;
        else
            existing["given"] = new JsonArray(given);
    }

    private static JsonObject? Name(JsonObject resource)
    {
        var names = (resource["name"] as JsonArray ?? []).OfType<JsonObject>();
        return names.FirstOrDefault(name => (string?)name["use"] == "official") ?? names.FirstOrDefault();
    }

    private static void MergeFirstEntry(JsonObject resource, JsonObject desired, string arrayName, string valueName)
    {
        var intended = (desired[arrayName] as JsonArray)?.FirstOrDefault();
        if (resource[arrayName] is JsonArray { Count: > 0 } existing)
        {
            if (intended is not null)
                existing[0]![valueName] = intended[valueName]?.DeepClone();
            else if (existing.Count > 1)
                existing.RemoveAt(0);
            else
                resource.Remove(arrayName);
        }
        else if (intended is not null)
        {
            resource[arrayName] = desired[arrayName]?.DeepClone();
        }
    }

    private static void ReplaceOwnedEntries(JsonObject current, JsonObject desired, string property, Func<JsonNode, bool> owned)
    {
        var existing = (current[property] as JsonArray ?? []).OfType<JsonNode>();
        var replacements = (desired[property] as JsonArray ?? []).OfType<JsonNode>();
        var merged = existing.Where(entry => !owned(entry)).Concat(replacements).Select(entry => entry.DeepClone()).ToArray();
        if (merged.Length == 0)
            current.Remove(property);
        else
            current[property] = new JsonArray(merged);
    }

    public string Endpoint(object entity)
    {
        var map = Maps[entity.GetType()];
        var id = (int)map.Key.GetValue(entity)!;
        return $"{map.Type}/{ResourceId(map, id)}";
    }

    public JsonObject Encode(object entity, int? coursePatientId = null)
    {
        var map = Maps[entity.GetType()];
        var id = (int)map.Key.GetValue(entity)!;
        var result = new JsonObject
        {
            ["resourceType"] = map.Type,
            ["id"] = ResourceId(map, id),
            ["identifier"] = new JsonArray(Identifier(IdentifierSystem, $"{Dataset}:{map.Slug}:{id}")),
            ["meta"] = new JsonObject { ["tag"] = new JsonArray(new JsonObject
                { ["system"] = DatasetSystem, ["code"] = Dataset }) }
        };
        var extensions = new JsonArray();
        foreach (var property in map.Fields)
        {
            if (property.GetValue(entity) is { } value)
                extensions.Add(Extension(property.Name, value));
        }
        if (extensions.Count != 0)
            result["extension"] = extensions;

        switch (entity)
        {
            case Pacient patient:
                result["identifier"]!.AsArray().Add(Identifier(NationalIdSystem, patient.RodneCislo));
                result["name"] = new JsonArray(new JsonObject
                {
                    ["use"] = "official",
                    ["family"] = patient.LastName,
                    ["given"] = new JsonArray((JsonNode?)patient.FirstName)
                });
                break;
            case Serie series:
                result["status"] = series.Odstraneno ? "entered-in-error" : series.Archivovano ? "revoked" : "active";
                result["intent"] = "plan";
                result["subject"] = Reference(typeof(Pacient), series.PacientID);
                result["title"] = series.Name;
                AddNote(result, series.Note);
                break;
            case Kurz course:
                if (coursePatientId is not > 0)
                    throw new ArgumentException("A course requires its series' patient ID.", nameof(coursePatientId));
                result["status"] = course.Aktivni ? (course.Naplanovano ? "active" : "draft") : "revoked";
                result["intent"] = "plan";
                result["code"] = new JsonObject { ["text"] = course.Name };
                result["subject"] = Reference(typeof(Pacient), coursePatientId.Value);
                result["basedOn"] = new JsonArray(Reference(typeof(Serie), course.SerieID));
                AddNote(result, course.Note);
                break;
            case LuAktivita appointment:
                EncodeAppointment(result, appointment);
                break;
        }
        return result;
    }

    public object Decode(JsonObject resource)
    {
        var (type, map) = Maps.Single(pair => pair.Value.Type == RequiredString(resource["resourceType"], "resourceType"));
        var id = Id(map, RequiredString(resource["id"], "id"));
        object entity = type == typeof(Pacient) ? new Pacient
        {
            FirstName = RequiredString(Name(resource)?["given"]?.AsArray().FirstOrDefault(), "name.given"),
            LastName = RequiredString(Name(resource)?["family"], "name.family"),
            RodneCislo = RequiredString(FindIdentifier(resource["identifier"], NationalIdSystem), "identifier (rodné číslo)")
        } : type == typeof(Serie) ? new Serie
        {
            Name = RequiredString(resource["title"], "title"),
            Note = ReadNote(resource),
            PacientID = ReadReference(resource["subject"], typeof(Pacient))
        } : type == typeof(Kurz) ? new Kurz
        {
            Name = RequiredString(resource["code"]?["text"], "code.text"),
            Note = ReadNote(resource),
            SerieID = ReadReference((resource["basedOn"] as JsonArray)?.FirstOrDefault(reference =>
                ((string?)reference?["reference"])?.StartsWith($"CarePlan/{Dataset}-series-", StringComparison.Ordinal) == true), typeof(Serie)),
            Aktivni = (string?)resource["status"] is not ("revoked" or "entered-in-error")
        } : DecodeAppointment(resource);
        map.Key.SetValue(entity, id);
        var extensions = resource["extension"] as JsonArray;
        foreach (var property in map.Fields)
        {
            var url = ExtensionBase + JsonNamingPolicy.CamelCase.ConvertName(property.Name);
            var extension = extensions?.FirstOrDefault(node => (string?)node?["url"] == url)?.AsObject();
            if (extension?.TryGetPropertyValue(ValueName(property.PropertyType), out var value) == true && value is not null)
                property.SetValue(entity, value.Deserialize(property.PropertyType));
        }
        if (entity is AuditableEntity audit && string.IsNullOrWhiteSpace(audit.VytvorenoKym))
            audit.SetCreated("FHIR");
        var status = (string?)resource["status"];
        if (entity is Serie series)
        {
            series.Archivovano = status == "revoked" || status == "entered-in-error" && series.Archivovano;
            series.Odstraneno = status == "entered-in-error";
            // Uzivatel records are not synced from FHIR; nulling these avoids FK failures in a fresh SQLite DB
            series.StazeniUzivatelID = null;
            series.KonturaceUzivatelID = null;
            series.PlanovaniUzivatelID = null;
            series.ZahajeniUzivatelID = null;
        }
        else if (entity is Kurz course)
        {
            course.Aktivni = status is not ("revoked" or "entered-in-error");
            // Lookup tables (Lokalita, Technika, Urychlovac) are not synced from FHIR; null to avoid FK failures
            course.LokalitaID = null;
            course.TechnikaID = null;
            course.UrychlovacID = null;
        }
        else if (entity is LuAktivita appointment)
        {
            if ((string?)resource["start"] is { } start)
                appointment.ActivityStartDateTime = DateTimeOffset.Parse(start, CultureInfo.InvariantCulture).UtcDateTime;
            if ((string?)resource["end"] is { } end)
                appointment.ActivityEndDateTime = DateTimeOffset.Parse(end, CultureInfo.InvariantCulture).UtcDateTime;
            appointment.AppointmentStatus = status switch
            {
                "fulfilled" => "Completed",
                "booked" => "Open",
                _ => appointment.AppointmentStatus
            };
        }
        return entity;
    }

    private static void EncodeAppointment(JsonObject resource, LuAktivita item)
    {
        resource["description"] = item.ActivityName;
        resource["requestedPeriod"] = new JsonArray(new JsonObject { ["start"] = Utc(item.AppointmentDateTime) });
        if (item.ActivityStartDateTime is { } start && item.ActivityEndDateTime is { } end)
        {
            resource["start"] = Utc(start);
            resource["end"] = Utc(end);
            resource["status"] = item.AppointmentStatus == "Completed" ? "fulfilled" : "booked";
        }
        else
        {
            resource["status"] = "pending";
        }
        resource["participant"] = new JsonArray(
            Participant("Patient", "urn:aria:dim-patient-id", item.DimPatientID.ToString(CultureInfo.InvariantCulture)),
            Participant("Device", "urn:rt-careflow:machine-id", item.MachineId));
    }

    private static LuAktivita DecodeAppointment(JsonObject resource)
    {
        var participants = resource["participant"] as JsonArray ?? [];
        var patient = participants.Select(node => node?["actor"])
            .FirstOrDefault(actor => (string?)actor?["identifier"]?["system"] == "urn:aria:dim-patient-id");
        var machine = participants.Select(node => node?["actor"])
            .FirstOrDefault(actor => (string?)actor?["identifier"]?["system"] == "urn:rt-careflow:machine-id");
        var scheduled = (resource["requestedPeriod"] as JsonArray)?.FirstOrDefault()?["start"] ?? resource["start"];
        return new LuAktivita
        {
            DimPatientID = int.Parse(RequiredString(patient?["identifier"]?["value"], "participant patient identifier"), CultureInfo.InvariantCulture),
            MachineId = RequiredString(machine?["identifier"]?["value"], "participant device identifier"),
            ActivityName = RequiredString(resource["description"], "description"),
            AppointmentDateTime = DateTimeOffset.Parse(RequiredString(scheduled, "appointment time"), CultureInfo.InvariantCulture).UtcDateTime
        };
    }

    private string ResourceId(ResourceMap map, int id)
    {
        if (id <= 0)
            throw new InvalidOperationException("A clinical resource requires an assigned positive integer ID.");
        return $"{Dataset}-{map.Slug}-{id.ToString(CultureInfo.InvariantCulture)}";
    }

    private int Id(ResourceMap map, string id)
    {
        var prefix = $"{Dataset}-{map.Slug}-";
        if (id.StartsWith(prefix, StringComparison.Ordinal) &&
            int.TryParse(id.AsSpan(prefix.Length), NumberStyles.None, CultureInfo.InvariantCulture, out var value) && value > 0)
            return value;
        throw new FormatException($"Invalid {map.Type} resource ID in RT-CareFlow dataset '{Dataset}'.");
    }

    private JsonObject Reference(Type type, int id) => new() { ["reference"] = $"{Maps[type].Type}/{ResourceId(Maps[type], id)}" };

    private int ReadReference(JsonNode? reference, Type type)
    {
        var map = Maps[type];
        var value = RequiredString(reference?["reference"], $"{map.Type} reference");
        var prefix = map.Type + "/";
        if (!value.StartsWith(prefix, StringComparison.Ordinal))
            throw new FormatException($"Expected a relative {map.Type} reference in the RT-CareFlow dataset.");
        return Id(map, value[prefix.Length..]);
    }

    private static JsonObject Participant(string type, string system, string value) => new()
    {
        ["actor"] = new JsonObject { ["type"] = type, ["identifier"] = Identifier(system, value) },
        ["status"] = "accepted"
    };

    private static JsonObject Identifier(string system, string value) => new() { ["system"] = system, ["value"] = value };
    private static JsonNode? FindIdentifier(JsonNode? ids, string system) =>
        (ids as JsonArray)?.FirstOrDefault(node => (string?)node?["system"] == system)?["value"];
    private static string RequiredString(JsonNode? node, string field) =>
        (string?)node ?? throw new FormatException($"FHIR resource is missing {field}.");
    private static void AddNote(JsonObject resource, string? note)
    {
        if (!string.IsNullOrEmpty(note))
            resource["note"] = new JsonArray(new JsonObject { ["text"] = note });
    }
    private static string? ReadNote(JsonObject resource) => (string?)(resource["note"] as JsonArray)?.FirstOrDefault()?["text"];

    private static JsonObject Extension(string name, object value) => new()
    {
        ["url"] = ExtensionBase + JsonNamingPolicy.CamelCase.ConvertName(name),
        [ValueName(value.GetType())] = value is DateTime dateTime ? (JsonNode?)Utc(dateTime) : JsonSerializer.SerializeToNode(value)
    };

    private static string ValueName(Type type) => Type.GetTypeCode(Nullable.GetUnderlyingType(type) ?? type) switch
    {
        TypeCode.Boolean => "valueBoolean",
        TypeCode.Int32 => "valueInteger",
        TypeCode.DateTime => "valueDateTime",
        TypeCode.String => "valueString",
        _ when (Nullable.GetUnderlyingType(type) ?? type) == typeof(DateOnly) => "valueDate",
        _ => throw new NotSupportedException($"No FHIR extension conversion for {type.Name}.")
    };

    private static string Utc(DateTime date) =>
        (date.Kind == DateTimeKind.Unspecified ? DateTime.SpecifyKind(date, DateTimeKind.Utc) : date.ToUniversalTime())
        .ToString("O", CultureInfo.InvariantCulture);

    private sealed class ResourceMap(string type, string slug, string key, IEnumerable<string> fields)
    {
        private static Type EntityType(string resourceType) => resourceType switch
        {
            "Patient" => typeof(Pacient),
            "CarePlan" => typeof(Serie),
            "ServiceRequest" => typeof(Kurz),
            "Appointment" => typeof(LuAktivita),
            _ => throw new ArgumentOutOfRangeException(nameof(resourceType))
        };

        public string Type { get; } = type;
        public string Slug { get; } = slug;
        public PropertyInfo Key { get; } = EntityType(type).GetProperty(key)!;
        public PropertyInfo[] Fields { get; } = fields.Select(field =>
            (typeof(AuditableEntity).IsAssignableFrom(EntityType(type)) ? typeof(AuditableEntity).GetProperty(field) : null)
            ?? EntityType(type).GetProperty(field)
            ?? throw new ArgumentException($"Missing field '{field}' on {type}.")).ToArray();
    }
}
