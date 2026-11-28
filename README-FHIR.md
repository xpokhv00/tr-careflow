# RT-CareFlow with IRIS FHIR and SQLite

Use this branch with the local InterSystems IRIS for Health R4 server. IRIS is the clinical store. The app uses SQLite for its operational tables, edit leases, migration checkpoints, and a rebuildable read projection for existing API queries. MSSQL is a migration input. FHIR mode runs without an MSSQL connection.

See the [presentation brief](docs/fhir/presentation-brief.md) for the architecture and demo. The [technical guide](docs/fhir/technical-guide.md) includes the OpenAPI files and the steps for recording Plánování.

## Migrate the local test database

From the branch root in PowerShell, set the MSSQL connection string using your local credentials. The target is a new database file associated with one FHIR dataset. Use the same file and dataset when starting the API.

```powershell
$env:RTCAREFLOW_MIGRATION_SOURCE = Read-Host 'MSSQL connection string'
.\migrate-fhir-local.ps1
.\migrate-fhir-local.ps1 -Apply
Remove-Item Env:RTCAREFLOW_MIGRATION_SOURCE
```

The first run previews counts. Apply inserts missing resources using stable IDs and retains later edits and deletions in IRIS. The source is read inside a transaction and the migration writes only to the configured targets. The runner copies roles, codebooks, imports, API key hashes, and outbox records into SQLite. Edit leases belong to their original application session. The local launcher disables outbound delivery.

FHIR variables `Fhir__BaseUrl`, `Fhir__Username`, and `Fhir__Password` override the kit's local default endpoint and development credentials.

## Run the app

```powershell
.\start-fhir-local.ps1
```

The development API listens on [port 5055](http://127.0.0.1:5055/swagger/index.html). To run the frontend against it, use a separate terminal.

```powershell
Set-Location frontend
npm ci
$env:RTCAREFLOW_API_URL = 'http://127.0.0.1:5055'
npm run dev -- --host 127.0.0.1 --port 5174
```

## FHIR fields and Bruno

| RT-CareFlow record | FHIR resource | Main fields |
| --- | --- | --- |
| Patient | `Patient` | Official name and rodné číslo identifier |
| Series | `CarePlan` | Title, notes, and patient reference |
| Course | `ServiceRequest` | Planned work, notes, and references to patient and series |
| LU activity | `Appointment` | Scheduled time, ARIA patient identifier, and accelerator identifier |

Resources have `meta.tag` with system `urn:rt-careflow:dataset` and the dataset as code. Their ID is `<dataset>-<patient|series|course|appointment>-<numeric ID>`. The RT-CareFlow record identifier system is `urn:rt-careflow:record-id` and the rodné číslo system is `urn:rt-careflow:rodne-cislo`. FHIR edits displayed by the app must use the dataset tag and IDs from this convention.

Extensions use `https://rt-careflow.example/fhir/StructureDefinition/<camelCase source field>`. Audit times use `valueDateTime`, audit names use `valueString`, calendar dates use `valueDate`, record keys use `valueInteger`, and local flags use `valueBoolean`. The [codec](src/RT-CareFlow.Infrastructure/Fhir/ClinicalResourceCodec.cs) enumerates the source fields and their types. An ARIA appointment without an end time has a requested period and retains its ARIA status in the extension. An external ARIA patient identifier is preserved as a logical reference when a link to an RT-CareFlow patient is unavailable.

Open [bruno-fhir](bruno-fhir) in Bruno and select its Local environment. Direct writes are administrative operations under IRIS permissions. Use RT-CareFlow's API when you want the app to enforce its roles, leases, and notification rules.

## Verification

```powershell
dotnet build RT-CareFlow.sln
dotnet build tests/FhirMapping
$env:RTCAREFLOW_TEST_FHIR = '1'
dotnet tests/FhirMapping/bin/Debug/net8.0/FhirMapping.dll
```

For the cross-API integration check, start the API with a new SQLite file and a dataset prefixed `rtcf-test-`, then run `node tests/fhir-backend.integration.mjs` with `RTCAREFLOW_TEST_APP` and `RTCAREFLOW_TEST_DATASET` pointing to that instance. It verifies changes in both directions and removes its disposable FHIR record.
