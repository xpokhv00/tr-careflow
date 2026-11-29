# RT-CareFlow

Radiotherapy planning workflow app. Patients, series, courses, and LU scheduling activities are stored in InterSystems IRIS for Health as standard FHIR R4 resources. SQLite holds application state and a rebuildable read projection for the dashboard and existing queries. The app runs without an MSSQL connection in FHIR mode.

**Full documentation:** [DOCUMENTATION.md](DOCUMENTATION.md) — architecture, all API endpoints, FHIR integration, frontend screens, Bruno collections, migration, tests.

---

## Running the app

```powershell
.\start-fhir-local.ps1
```

| Service | URL |
|---|---|
| RT-CareFlow API + Swagger | http://127.0.0.1:5055/swagger/index.html |
| RT-CareFlow UI | http://127.0.0.1:5174/ |
| IRIS Management Portal | http://127.0.0.1:52773/csp/sys/UtilHome.csp |

To run the frontend separately:

```powershell
Set-Location frontend
npm ci
$env:RTCAREFLOW_API_URL = 'http://127.0.0.1:5055'
npm run dev -- --host 127.0.0.1 --port 5174
```

---

## FHIR integration overview

External tools and integrations can read and write patient, planning, and scheduling data through standard FHIR R4. RT-CareFlow still owns workflow actions such as assigning planning work, recording completion, enforcing edit leases, and sending notifications.

```
RT-CareFlow UI  ──►  RT-CareFlow REST API  ──►  IRIS FHIR R4  (clinical records)
                                           ──►  SQLite         (app state + read model)

Bruno / integration client  ──►  IRIS FHIR R4  (direct record access)

Access .accdb / MSSQL  ──►  migration tool  ──►  IRIS FHIR R4 + SQLite
```

**Two APIs serve different purposes:**

| API | Base URL | Use for | Auth |
|---|---|---|---|
| **IRIS FHIR R4** | `http://127.0.0.1:52773/fhir/r4` | Searching records, following links, versioned direct edits | HTTP Basic (`SuperUser` / `SYS`) |
| **RT-CareFlow REST** | `http://127.0.0.1:5055` | Planning queue, assigning work, recording completion, application rules | Bearer JWT |

---

## Resource mapping

| RT-CareFlow entity | FHIR resource type | Key fields |
|---|---|---|
| `Pacient` | `Patient` | Official name, rodné číslo identifier |
| `Serie` | `CarePlan` | Title, notes, patient reference, workflow stage extensions |
| `Kurz` | `ServiceRequest` | Planned work, notes, references to patient and series |
| `LuAktivita` | `Appointment` | Scheduled time, ARIA patient ID, accelerator ID |

### ID and tag conventions

- **Resource ID pattern:** `<dataset>-<patient|series|course|appointment>-<numericId>`
  — e.g. `rtcareflow-local-patient-38382`
- **Dataset tag:** `meta.tag` with system `urn:rt-careflow:dataset`, code `rtcareflow-local`
- **Record identifier system:** `urn:rt-careflow:record-id`
- **Rodné číslo identifier system:** `urn:rt-careflow:rodne-cislo`
- **Extension base URL:** `https://rt-careflow.example/fhir/StructureDefinition/<camelCaseFieldName>`
  — audit timestamps use `valueDateTime`, names use `valueString`, dates use `valueDate`,
  integer keys use `valueInteger`, flags use `valueBoolean`

---

## FHIR endpoints

Set `Accept: application/fhir+json` on all requests. Scope searches to the app dataset with
`_tag=urn:rt-careflow:dataset|rtcareflow-local` (encode `|` as `%7C` in URLs).

### Discovery

| Goal | Request |
|---|---|
| Server capabilities | `GET /metadata` |

### Patient

| Goal | Request |
|---|---|
| Find patient by source ID | `GET /Patient?identifier=urn:rt-careflow:record-id\|rtcareflow-local:patient:<id>` |
| Find patient by rodné číslo | `GET /Patient?identifier=urn:rt-careflow:rodne-cislo\|<rodneCislo>` |
| Read one patient | `GET /Patient/<fhirPatientId>` |

### Series (CarePlan)

| Goal | Request |
|---|---|
| All series for a patient | `GET /CarePlan?patient=Patient/<fhirPatientId>` |
| Read one series | `GET /CarePlan/<fhirSeriesId>` |

### Courses (ServiceRequest)

| Goal | Request |
|---|---|
| All courses in a series | `GET /ServiceRequest?based-on=CarePlan/<fhirSeriesId>` |
| Read one course | `GET /ServiceRequest/<fhirCourseId>` |

### Appointments (LU activities)

| Goal | Request |
|---|---|
| Count all imported appointments | `GET /Appointment?_summary=count&_tag=urn:rt-careflow:dataset\|rtcareflow-local` |
| All appointments for a patient | `GET /Appointment?patient=Patient/<fhirPatientId>` |

### Direct edits

Read the current resource first, make your change, then `PUT` it back:

```http
PUT /<ResourceType>/<id>
Content-Type: application/fhir+json
If-Match: W/"<versionId>"

{ ... modified resource JSON ... }
```

Preserve `meta.tag`, `identifier`, references, and extensions unrelated to the edit.
RT-CareFlow picks up direct FHIR edits on its next clinical request.
On a version conflict (HTTP 409) reread the resource and retry.

### Transactions

```http
POST /
Content-Type: application/fhir+json

{
  "resourceType": "Bundle",
  "type": "transaction",
  "entry": [
    {
      "resource": { ... },
      "request": { "method": "PUT", "url": "Patient/<id>", "ifMatch": "W/\"3\"" }
    }
  ]
}
```

---

## OpenAPI / Swagger

| Document | Location |
|---|---|
| **RT-CareFlow Swagger UI** (live) | http://127.0.0.1:5055/swagger/index.html |
| **RT-CareFlow OpenAPI spec** (static) | [docs/fhir/rt-careflow-planning.openapi.json](docs/fhir/rt-careflow-planning.openapi.json) |
| **IRIS FHIR OpenAPI spec** (static) | [docs/fhir/iris-fhir.openapi.json](docs/fhir/iris-fhir.openapi.json) |
| **FHIR capability statement** (live) | http://127.0.0.1:52773/fhir/r4/metadata |

The Swagger UI has two docs — **Internal API** (all controllers) and **Public API** (external-facing endpoints). Import either OpenAPI JSON file into Bruno with **Import Collection**, or paste it into [editor.swagger.io](https://editor.swagger.io).

The **Bruno FHIR collection** at [bruno-fhir/](bruno-fhir/) includes sequenced requests, variables, and live assertions. Select the **Local** environment before running.

---

## Migrating data

### From an Access `.accdb` file (direct)

Reads the legacy Access database and pushes directly to IRIS FHIR + SQLite.
See [tools/README.md](tools/README.md) for full instructions.

```powershell
$env:RTCAREFLOW_ACCESS_SOURCE = 'C:\path\to\Plánování radioterapie hackathon.accdb'
$env:ConnectionStrings__Sqlite = 'Data Source=C:\path\to\rt-careflow.db'

cd tools\AccessMigration
dotnet run          # preview
dotnet run -- --apply
```

### From MSSQL

```powershell
$env:RTCAREFLOW_MIGRATION_SOURCE = Read-Host 'MSSQL connection string'
.\migrate-fhir-local.ps1        # preview
.\migrate-fhir-local.ps1 -Apply
Remove-Item Env:RTCAREFLOW_MIGRATION_SOURCE
```

Both tools are idempotent — re-running skips already-imported records.

---

## Verification

```powershell
dotnet build RT-CareFlow.sln

# FHIR mapping unit tests
$env:RTCAREFLOW_TEST_FHIR = '1'
dotnet tests/FhirMapping/bin/Debug/net8.0/FhirMapping.dll

# Cross-API integration test (requires a running app instance)
# $env:RTCAREFLOW_TEST_APP    = 'http://127.0.0.1:5055'
# $env:RTCAREFLOW_TEST_DATASET = 'rtcf-test-<name>'
# node tests/fhir-backend.integration.mjs
```
