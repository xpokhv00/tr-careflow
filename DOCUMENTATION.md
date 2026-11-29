# RT-CareFlow — Comprehensive Documentation

Radiotherapy planning workflow system. Manages patients, treatment series, courses, and linear accelerator scheduling, with two persistence back-ends: **MSSQL mode** (classic SQL Server) and **FHIR mode** (InterSystems IRIS for Health as a FHIR R4 store + SQLite read-projection).

---

## Table of contents

1. [Architecture](#1-architecture)
2. [How to run](#2-how-to-run)
   - [FHIR mode (local dev)](#21-fhir-mode)
   - [MSSQL mode (Docker / Podman)](#22-mssql-mode)
3. [Data migration](#3-data-migration)
   - [Access → FHIR](#31-access--fhir-accessmigration)
   - [MSSQL → FHIR](#32-mssql--fhir-fhirmigration)
4. [Authentication](#4-authentication)
5. [RT-CareFlow REST API](#5-rt-careflow-rest-api)
   - [Auth](#51-auth)
   - [Patients — /api/v1/pacienti](#52-patients)
   - [Series — /api/v1/serie](#53-series)
   - [Courses — /api/v1/serie/{id}/kurzy](#54-courses)
   - [Codebooks — /api/v1/codebooks](#55-codebooks)
   - [Users — /api/v1/uzivatele](#56-users)
   - [Statistics — /api/v1/statistics](#57-statistics)
   - [Import inbox — /api/v1/importy](#58-import-inbox)
   - [LU Dashboard — /api/v1/lu-dashboard](#59-lu-dashboard)
   - [Archive — /api/v1/archiv](#510-archive)
   - [Device recommendations — /api/v1/pristroje](#511-device-recommendations)
   - [Public API — /public/v1](#512-public-api)
   - [Patient edit locks — /api/v1/pacienti/{id}/edit-lock](#513-patient-edit-locks)
6. [FHIR API (IRIS)](#6-fhir-api-iris)
   - [Resource mapping](#61-resource-mapping)
   - [ID and tag conventions](#62-id-and-tag-conventions)
   - [Searching](#63-searching)
   - [Direct edits](#64-direct-edits)
   - [Transactions](#65-transactions)
7. [Frontend screens](#7-frontend-screens)
8. [Workflow stages](#8-workflow-stages)
9. [Domain entities](#9-domain-entities)
10. [OpenAPI / Swagger](#10-openapi--swagger)
11. [Bruno API collections](#11-bruno-api-collections)
12. [Tests](#12-tests)

---

## 1. Architecture

```
┌─────────────────────┐       ┌───────────────────────────────┐
│  RT-CareFlow UI     │──────▶│  RT-CareFlow REST API  :5055  │
│  (React / UI5 WC)   │       │  Bearer JWT auth              │
└─────────────────────┘       │  CQRS via MediatR             │
                               └──────────────┬────────────────┘
                                              │
                              ┌───────────────┼────────────────┐
                              ▼               ▼                │
                   ┌──────────────┐  ┌──────────────┐         │
                   │  IRIS FHIR   │  │  SQLite       │         │
                   │  R4  :52773  │  │  read model   │         │
                   └──────────────┘  └──────────────┘         │
                                                               │
              External systems (ARIA, integrations)           │
              ──────────────────────────────────────          │
              Public API (ApiKey)  ───────────────────────────┘
              Direct FHIR  ─────────▶  IRIS FHIR R4

              Migration tools
              ─────────────────
              Access .accdb  ──▶  AccessMigration  ──▶  IRIS + SQLite
              MSSQL          ──▶  FhirMigration    ──▶  IRIS + SQLite
```

**Key architectural decisions:**

- **CQRS + MediatR** — all application logic is in `Commands` and `Queries` in the Application layer. Controllers are thin dispatchers.
- **Two Swagger docs** — `internal` (all controllers, requires JWT) and `public` (external-facing endpoints, requires `X-Api-Key`).
- **FHIR mode vs. MSSQL mode** — controlled by `Database__Provider` environment variable (`Sqlite` = FHIR mode; `SqlServer` = MSSQL mode). FHIR mode requires IRIS running and uses SQLite as a local read-projection.
- **ClinicalSync middleware** — in FHIR mode, every request to `/api/v1` and `/public/v1` is wrapped by a middleware that syncs changes to IRIS after the response is sent.
- **Edit locks** — concurrent editing of the same patient's data is prevented by an optimistic lease token (`X-Patient-Edit-Token` header). Workflow stage recording requires a valid lock.

---

## 2. How to run

### 2.1 FHIR mode

FHIR mode uses InterSystems IRIS as the primary store and SQLite as a local read-projection. No MSSQL dependency.

**Prerequisites:** IRIS container running (see the FHIR AI Hackathon Kit), Node.js, .NET 8 SDK.

```powershell
# From the worktree: FHIR-AI-Hackathon-Kit\.venv\worktrees\rt-careflow-fhir\
.\start-fhir-local.ps1
```

**What the script does:** sets environment variables and starts the API with `dotnet run`.

| Parameter | Default | Description |
|---|---|---|
| `-SqlitePath` | `.local/rtcareflow-fhir.db` | SQLite file path |
| `-Port` | `5055` | API listen port |
| `-Dataset` | `rtcareflow-local` | FHIR dataset tag |
| `-FhirUrl` | `http://127.0.0.1:52773/fhir/r4` | IRIS FHIR R4 base URL |

**Environment variables set by the script:**

```
ASPNETCORE_ENVIRONMENT=Development
Database__Provider=Sqlite
ConnectionStrings__Sqlite=Data Source=<SqlitePath>
Fhir__Enabled=true
Fhir__Dataset=<Dataset>
Fhir__BaseUrl=<FhirUrl>
Outbox__Enabled=false
```

**Service URLs once running:**

| Service | URL |
|---|---|
| RT-CareFlow API | http://127.0.0.1:5055 |
| Swagger UI | http://127.0.0.1:5055/swagger/index.html |
| IRIS Management Portal | http://127.0.0.1:52773/csp/sys/UtilHome.csp |

**Running the frontend separately (for hot reload):**

```powershell
Set-Location frontend
npm ci
$env:RTCAREFLOW_API_URL = 'http://127.0.0.1:5055'
npm run dev -- --host 127.0.0.1 --port 5174
```

Frontend is then available at http://127.0.0.1:5174/.

---

### 2.2 MSSQL mode

MSSQL mode uses SQL Server and runs via Docker Compose (or Podman Compose).

**Prerequisites:** Docker Desktop or Podman, Node.js, .NET 8 SDK.

```powershell
# Docker
docker compose up -d

# Podman
.\podman-compose.ps1
```

**Services started:**

| Service | Port | Notes |
|---|---|---|
| SQL Server (mssql) | 1433 | Password: `RTCareFlow_Pass1!` |
| RT-CareFlow API | 8080 | Dev mode, Swagger at `:8080/swagger` |
| Frontend | 3000 | Vite dev server |

**Connection string (dev):**

```
Server=127.0.0.1,1433;Database=RTCareFlow;User Id=sa;Password=RTCareFlow_Pass1!;...
```

> **Note:** Always use `127.0.0.1` instead of `localhost` — Podman's wslrelay only binds on IPv4.

---

## 3. Data migration

### 3.1 Access → FHIR (AccessMigration)

Reads a legacy `.accdb` Access database and pushes data directly to IRIS FHIR R4 + SQLite. Windows only (requires Microsoft Access Database Engine 2016 Redistributable 64-bit).

**Environment variables:**

| Variable | Required | Default | Description |
|---|---|---|---|
| `RTCAREFLOW_ACCESS_SOURCE` | Yes | — | Absolute path to the `.accdb` file |
| `ConnectionStrings__Sqlite` | For `--apply` only | — | e.g. `Data Source=C:\path\to\rt-careflow.db` |
| `Fhir__BaseUrl` | No | `http://127.0.0.1:52773/fhir/r4` | IRIS base URL |
| `Fhir__Dataset` | No | `rtcareflow-local` | Dataset tag |
| `Fhir__Username` | No | `SuperUser` | IRIS basic-auth username |
| `Fhir__Password` | No | `SYS` | IRIS basic-auth password |

**Preview (read-only, writes nothing):**

```bat
cd tools\AccessMigration
set RTCAREFLOW_ACCESS_SOURCE=C:\path\to\Plánování radioterapie hackathon.accdb
dotnet run
```

**Apply (write to FHIR + SQLite):**

```bat
set RTCAREFLOW_ACCESS_SOURCE=C:\path\to\file.accdb
set ConnectionStrings__Sqlite=Data Source=C:\path\to\rt-careflow.db
dotnet run -- --apply
```

**What `--apply` does:**

1. Reads all Access tables via OleDb.
2. Writes codebook rows (`Uzivatel`, `Lokalita`, `Technika`, `Urychlovac`) to SQLite.
3. Encodes clinical resources as FHIR JSON and pushes to IRIS in batches of 100.
4. Pulls the full FHIR dataset back and writes it into SQLite as the read-projection.
5. Records each imported endpoint in `AccessMigrationRecord` for idempotency — re-running skips already-imported records.

**ID mapping from the old schema:**

| Old table | Old PK | New entity | New PK | Offset |
|---|---|---|---|---|
| `Fyzik` | `FyzikID` | `Uzivatel` | `UzivatelID` | +1000 |
| `Lekar` | `LekarID` | `Uzivatel` | `UzivatelID` | +2000 |
| `Pacient` | `PacientID` | `Pacient` | `PacientID` | — |
| `Serie` | `SerieID` | `Serie` | `SerieID` | — |
| `Kurz` | `KurzID` | `Kurz` | `KurzID` | — |

The old `Serie.OVSDatum` maps to `Serie.CtSimDatum`. The current `OVS` field is a computed property (previous working day before `ZahajeniDatum`) and is a different concept.

---

### 3.2 MSSQL → FHIR (FhirMigration)

Migrates data from an existing SQL Server deployment to IRIS FHIR R4 + SQLite. Same idempotency and env-var pattern as AccessMigration.

```powershell
# Using the helper script
$env:RTCAREFLOW_MIGRATION_SOURCE = Read-Host 'MSSQL connection string'
.\migrate-fhir-local.ps1        # preview
.\migrate-fhir-local.ps1 -Apply
Remove-Item Env:RTCAREFLOW_MIGRATION_SOURCE
```

```bat
# Or directly
cd tools\FhirMigration
set RTCAREFLOW_MIGRATION_SOURCE=Server=127.0.0.1;Database=RTCareFlow;User Id=sa;Password=...
dotnet run
dotnet run -- --apply
```

---

## 4. Authentication

### RT-CareFlow REST API — Bearer JWT

All `/api/v1/` endpoints (except the auth endpoints) require a `Bearer <token>` header.

In Development, obtain a token for any user with:

```http
POST /api/v1/auth/dev-token
Content-Type: application/json

{ "uzivatelId": 1031 }
```

Returns `{ "token": "..." }`. The token encodes the user's ID, name, and role.

**Roles:**

| Role | Access |
|---|---|
| `Lekar` | Record zakreslení workflow step, read all data |
| `Fyzik` | Record stažení, konturace, plánování workflow steps, read all data |
| `Admin` | User management (`/api/v1/uzivatele`), read all data |

### Public API — ApiKey

Endpoints under `/public/v1/` use `X-Api-Key: <key>` header instead of JWT. The key is configured in `appsettings.json` under `ApiKey`.

### IRIS FHIR — HTTP Basic

FHIR calls to `http://127.0.0.1:52773/fhir/r4` use HTTP Basic authentication.

Default credentials: `SuperUser` / `SYS`.

---

## 5. RT-CareFlow REST API

Base URL: `http://127.0.0.1:5055` (FHIR mode) or `http://127.0.0.1:8080` (MSSQL mode)

All requests/responses are `application/json` unless noted.

---

### 5.1 Auth

#### `POST /api/v1/auth/dev-token` — Get dev JWT (Development only)

No authentication required.

**Request body:**
```json
{ "uzivatelId": 1031 }
```

**Response `200`:**
```json
{ "token": "<jwt>" }
```

#### `GET /api/v1/auth/dev-users` — List dev users (Development only)

Returns all users for the dev login picker.

---

### 5.2 Patients

**Auth:** Bearer JWT

#### `GET /api/v1/pacienti` — List patients

**Query params:**

| Param | Type | Description |
|---|---|---|
| `page` | int | Page number (default 1) |
| `pageSize` | int | Items per page (default 20) |
| `search` | string | Free-text search on name / rodné číslo |

**Response `200`:**
```json
{
  "items": [
    {
      "pacientID": 1,
      "lastName": "Novák",
      "firstName": "Jan",
      "fullName": "Novák Jan",
      "vytvorenoKym": "admin",
      "vytvorenoDatumCas": "2026-01-01T10:00:00",
      "zmenenoKym": null,
      "zmenenoDatumCas": null
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

#### `GET /api/v1/pacienti/{id}` — Get patient detail

**Response `200`:**  Same as list item + `rodneCislo` and `serie` array.

#### `POST /api/v1/pacienti` — Create patient

**Request body:**
```json
{
  "rodneCislo": "900101/1234",
  "lastName": "Novák",
  "firstName": "Jan"
}
```

**Response `201`:** Patient detail DTO.

#### `PUT /api/v1/pacienti/{id}` — Update patient

**Request body:** Same shape as create (fields that can change).

#### `DELETE /api/v1/pacienti/{id}` — Soft-delete patient

---

### 5.3 Series

**Auth:** Bearer JWT

#### `GET /api/v1/serie` — List series (paginated)

**Query params:**

| Param | Type | Description |
|---|---|---|
| `page` | int | Page (default 1) |
| `pageSize` | int | Items per page (default 20) |
| `search` | string | Free-text |
| `sortBy` | string | Field to sort by |
| `sortDesc` | bool | Descending sort |
| `archivovano` | bool? | Filter archived |
| `odstraneno` | bool? | Filter deleted |
| `zahajeniOd` / `zahajeniDo` | DateOnly | Start date range |
| `ctSimOd` / `ctSimDo` | DateOnly | CT-sim date range |
| `zakresleniOd` / `zakresleniDo` | DateOnly | Zakreslení date range |
| `planovaniUzivatelId` | int | Filter by planning user |
| `stazeniUzivatelId` | int | Filter by stažení user |
| `konturaceUzivatelId` | int | Filter by konturace user |
| `pacientId` | int | Filter by patient |
| `kPlanovani` | bool | Only series ready to plan |
| `urgentOvs` | bool | Only series with urgent OVS |

**Response `200`:** `PagedResult<SerieListItemDto>`

```json
{
  "items": [{
    "serieID": 1,
    "pacientID": 1,
    "rodneCislo": "900101/1234",
    "pacientFullName": "Novák Jan",
    "name": "RT hlava-krk #1",
    "ctSimDatum": "2026-01-15",
    "zahajeniDatum": "2026-01-20",
    "ovs": "2026-01-19",
    "zakresleniDatum": null,
    "archivovano": false,
    "odstraneno": false,
    "workflow": { ... },
    "vytvorenoKym": "admin",
    "vytvorenoDatumCas": "2026-01-01T10:00:00",
    "zmenenoKym": null,
    "zmenenoDatumCas": null
  }],
  "total": 1, "page": 1, "pageSize": 20
}
```

#### `GET /api/v1/serie/{id}` — Get series detail

**Response `200`:** `SerieDetailDto` = list item + `note`, `kurzy[]`, `importy[]`.

#### `POST /api/v1/serie` — Create series

**Request body:**
```json
{
  "pacientId": 1,
  "name": "RT hlava-krk #1",
  "ctSimDatum": "2026-01-15",
  "stazeniUzivatelId": null,
  "stazenoDatumCas": null,
  "konturaceUzivatelId": null,
  "konturaceDatumCas": null,
  "zahajeniDatum": null,
  "zakresleniDatum": null,
  "planovaniUzivatelId": null,
  "planovaniDatumCas": null,
  "note": null
}
```

**Response `201`:** Series detail DTO.

#### `PUT /api/v1/serie/{id}` — Update series

**Request body:**
```json
{
  "name": "...",
  "ctSimDatum": "2026-01-15",
  "zahajeniDatum": null,
  "note": null,
  "preserveFyzikStages": true,
  "preserveZakresleni": true,
  "preserveZahajeni": true
}
```

#### `POST /api/v1/serie/{id}/workflow/{stage}` — Record workflow stage

**Requires** `X-Patient-Edit-Token: <token>` header (acquire with the edit-lock endpoint first).

**Stages:**

| `stage` value | Meaning | Who records |
|---|---|---|
| `ctSim` | CT simulation date set | — (set via PUT) |
| `stazeni` | CT data downloaded from planning system | Fyzik |
| `konturace` | Contouring assigned | Fyzik |
| `zakresleni` | Prescribing doctor | Lekar |
| `planovani` | Planning scheduled | Fyzik |
| `zahajeni` | Treatment started | — (set via PUT) |

**Request body (only for `planovani`):**
```json
{ "plannedAt": "2026-02-01T09:00:00" }
```

**Response `204`** on success. `423 Locked` if edit token header is missing.

#### `POST /api/v1/serie/{id}/archive` — Archive series

Moves series to the archive. Requires Bearer JWT.

#### `POST /api/v1/serie/{id}/restore` — Restore from archive

---

### 5.4 Courses

**Auth:** Bearer JWT. Courses are nested under a series.

#### `GET /api/v1/serie/{serieId}/kurzy` — List courses

#### `GET /api/v1/serie/{serieId}/kurzy/{id}` — Get course detail

#### `POST /api/v1/serie/{serieId}/kurzy` — Create course

**Request body:**
```json
{
  "serieId": 1,
  "name": "Kurz 1",
  "lokalitaId": null,
  "technikaId": null,
  "urychlovacId": null,
  "naplanovano": false,
  "overeno": false,
  "pocetFrakci": null,
  "note": null
}
```

#### `PUT /api/v1/serie/{serieId}/kurzy/{id}` — Update course

#### `DELETE /api/v1/serie/{serieId}/kurzy/{id}` — Soft-delete course

#### `POST /api/v1/serie/{serieId}/kurzy/{id}/restore` — Restore deleted course

---

### 5.5 Codebooks

**Auth:** Bearer JWT

#### `GET /api/v1/codebooks/lokality` — List treatment locations

#### `POST /api/v1/codebooks/lokality` — Create location

#### `PUT /api/v1/codebooks/lokality/{id}` — Update location

#### `GET /api/v1/codebooks/techniky` — List techniques

#### `POST /api/v1/codebooks/techniky` — Create technique

#### `PUT /api/v1/codebooks/techniky/{id}` — Update technique

#### `GET /api/v1/codebooks/urychlovace` — List accelerators (devices)

#### `POST /api/v1/codebooks/urychlovace` — Create accelerator

#### `PUT /api/v1/codebooks/urychlovace/{id}` — Update accelerator

#### `GET /api/v1/codebooks/uzivatele` — List users (reference data)

Returns `[{ uzivatelID, fullName, role, aktivni }]`.

---

### 5.6 Users

**Auth:** Bearer JWT, **Admin role only**

#### `GET /api/v1/uzivatele` — List all users

#### `POST /api/v1/uzivatele` — Create user

**Request body:**
```json
{
  "externalID": "domain\\username",
  "lastName": "Nový",
  "firstName": "Uživatel",
  "role": "Fyzik",
  "aktivni": true,
  "email": "uzivatel@example.com"
}
```

#### `PUT /api/v1/uzivatele/{id}` — Update user

---

### 5.7 Statistics

**Auth:** Bearer JWT

#### `GET /api/v1/statistics` — General statistics

**Response:**
```json
{
  "pristroje": [{ "label": "TrueBeam_LU1", "count": 42 }],
  "lokality": [...],
  "fyzici": [...],
  "lekari": [...]
}
```

#### `GET /api/v1/statistics/plany` — Planning statistics

**Query params:** `od` (DateOnly), `do` (DateOnly)

**Response:** Plan statistics pivot table (Fyzici/Lekari × Techniky + totals).

---

### 5.8 Import inbox

**Auth:** Bearer JWT

#### `GET /api/v1/importy` — List pending import records

Returns records with `stav = Prijato` awaiting confirmation.

#### `POST /api/v1/importy/{id}/zpracovat` — Confirm and process import

Creates the patient + series/course in the system.

#### `POST /api/v1/importy/{id}/zamitat` — Reject import record

#### `GET /api/v1/importy/davky` — List import batches (CSV history)

#### `POST /api/v1/importy/davky/{id}/reload` — Retry a failed batch

---

### 5.9 LU Dashboard

**Auth:** Bearer JWT

#### `GET /api/v1/lu-dashboard` — Daily LU activity dashboard

**Query param:** `date` (string `yyyy-MM-dd`)

**Response:**
```json
{
  "date": "2026-11-29",
  "dates": ["2026-11-28", "2026-11-29", "2026-11-30"],
  "kpis": {
    "treatmentPatients": 42,
    "newSetups": 3,
    "pediatricPatients": 1,
    "stereotacticPatients": 2,
    "interruptedPatients": 0
  },
  "machines": [
    {
      "machineId": "TrueBeam_LU1",
      "patientCount": 15,
      "firstTime": "07:00",
      "lastTime": "16:30",
      "completed": 10,
      "remaining": 5
    }
  ]
}
```

---

### 5.10 Archive

**Auth:** Bearer JWT

#### `GET /api/v1/archiv` — List archived series (read-only)

Returns flattened serie+kurz rows.

---

### 5.11 Device recommendations

**Auth:** Bearer JWT

#### `GET /api/v1/pristroje/doporuceni` — Get device load recommendations

Returns capacity and load per accelerator to aid planning assignment.

---

### 5.12 Public API

**Auth:** `X-Api-Key: <key>` header (no JWT required). Intended for ARIA and other external systems.

#### `GET /public/v1/serie` — List series (external view)

Simplified series list for external consumers.

#### `GET /public/v1/pacienti/{rodneCislo}` — Get patient by rodné číslo

#### `POST /public/v1/lu-aktivity` — Submit LU activity appointments

**Request body (array):**
```json
[
  {
    "appointmentDateTime": "2026-11-10T07:00:00+01:00",
    "activityNameENU": "2_Daily Treatment",
    "dimPatientID": 42,
    "appointmentStatus": "Open",
    "machineId": "TrueBeam_LU1"
  }
]
```

Creates or updates `LuAktivita` records (upsert by `AppointmentDateTime` + `DimPatientID` + `MachineId`).

#### `POST /public/v1/import/pacienti` — Submit patient import request

Sends one patient or a batch for the import inbox. The import sits with `stav = Prijato` until confirmed by an operator.

**Request body (single or array):**
```json
{
  "patientId": "8611156316",
  "lastName": "Bondarenko",
  "firstName": "Jitka",
  "courseId": "C2.1",
  "ctSimDate": "2026-09-17"
}
```

Returns immediately. Duplicate submissions are silently deduplicated (status becomes `Aktualizovano` or `Ignorovano`).

---

### 5.13 Patient edit locks

**Auth:** Bearer JWT

An optimistic lease token prevents concurrent editing of the same patient's data. The lock is per-patient and per-token; multiple tokens for the same patient can coexist (they don't conflict). Any workflow-modifying operation requires the token to be in the `X-Patient-Edit-Token` request header.

#### `PUT /api/v1/pacienti/{patientId}/edit-lock/{token}` — Acquire lock

Call before opening an edit dialog or recording a workflow step.

#### `DELETE /api/v1/pacienti/{patientId}/edit-lock/{token}` — Release lock

Call when the edit dialog is closed or the action completes.

---

## 6. FHIR API (IRIS)

Base URL: `http://127.0.0.1:52773/fhir/r4`  
Auth: HTTP Basic `SuperUser` / `SYS`  
Headers: `Accept: application/fhir+json`

---

### 6.1 Resource mapping

| RT-CareFlow entity | FHIR resource type | Slug in ID |
|---|---|---|
| `Pacient` | `Patient` | `patient` |
| `Serie` | `CarePlan` | `series` |
| `Kurz` | `ServiceRequest` | `course` |
| `LuAktivita` | `Appointment` | `appointment` |

**Fields stored as FHIR extensions** (base URL `https://rt-careflow.example/fhir/StructureDefinition/<camelCaseFieldName>`):

- `Patient`: audit timestamps (`vytvorenoKym`, `vytvorenoDatumCas`, etc.)
- `CarePlan`: `ctSimDatum`, `zahajeniDatum`, `zakresleniDatum`, `ovs`, workflow step fields, audit
- `ServiceRequest`: `naplanovano`, `overeno`, `pocetFrakci`, `aktivni`, `lokalitaId`, `technikaId`, `urychlovacId`, audit
- `Appointment`: `activityName`, `appointmentStatus`, `dimPatientID`, `machineId`, `isAriaFeedAppointment`, `oncologistSer`, audit

Extension value types: `valueDateTime`, `valueString`, `valueDate`, `valueInteger`, `valueBoolean`.

---

### 6.2 ID and tag conventions

**Resource ID pattern:** `{dataset}-{slug}-{numericId}`  
Example: `rtcareflow-local-patient-38382`

**Dataset tag** (on every resource):
```json
"meta": {
  "tag": [{ "system": "urn:rt-careflow:dataset", "code": "rtcareflow-local" }]
}
```

**Identifier systems:**

| System | Used for |
|---|---|
| `urn:rt-careflow:record-id` | Internal numeric ID, format `{dataset}:{slug}:{id}` |
| `urn:rt-careflow:rodne-cislo` | Czech national ID (Patient only) |
| `urn:aria:dim-patient-id` | ARIA DIM patient ID (Appointment) |
| `urn:rt-careflow:machine-id` | Accelerator ID (Appointment) |

---

### 6.3 Searching

Always scope searches to the dataset to avoid cross-dataset collisions:  
`_tag=urn:rt-careflow:dataset|rtcareflow-local` (URL-encode `|` as `%7C`).

#### Patients

```http
# Find by internal ID
GET /Patient?identifier=urn:rt-careflow:record-id|rtcareflow-local:patient:38382

# Find by rodné číslo
GET /Patient?identifier=urn:rt-careflow:rodne-cislo|900101/1234

# Read one
GET /Patient/rtcareflow-local-patient-38382
```

#### Series (CarePlan)

```http
# All series for a patient
GET /CarePlan?patient=Patient/rtcareflow-local-patient-38382

# One series
GET /CarePlan/rtcareflow-local-series-5
```

#### Courses (ServiceRequest)

```http
# All courses in a series
GET /ServiceRequest?based-on=CarePlan/rtcareflow-local-series-5

# One course
GET /ServiceRequest/rtcareflow-local-course-12
```

#### Appointments (LU activities)

```http
# Count all appointments
GET /Appointment?_summary=count&_tag=urn:rt-careflow:dataset%7Crtcareflow-local

# Appointments for a patient
GET /Appointment?patient=Patient/rtcareflow-local-patient-38382
```

#### Server capabilities

```http
GET /metadata
```

---

### 6.4 Direct edits

Read → modify → PUT back with `If-Match`:

```http
GET /Patient/rtcareflow-local-patient-38382
# Note the versionId from meta.versionId

PUT /Patient/rtcareflow-local-patient-38382
Content-Type: application/fhir+json
If-Match: W/"3"

{ ...modified resource... }
```

**Rules:**
- Preserve `meta.tag`, `identifier`, references to other resources, and extensions your edit is not targeting.
- RT-CareFlow picks up direct FHIR edits on its next clinical request via ClinicalSync.
- On HTTP 409 (version conflict): re-read and retry.

---

### 6.5 Transactions

Group multiple operations atomically:

```http
POST /
Content-Type: application/fhir+json

{
  "resourceType": "Bundle",
  "type": "transaction",
  "entry": [
    {
      "resource": { ... },
      "request": { "method": "PUT", "url": "Patient/rtcareflow-local-patient-1", "ifMatch": "W/\"2\"" }
    }
  ]
}
```

---

## 7. Frontend screens

The frontend is a React application using **UI5 Web Components React** (`@ui5/webcomponents-react`) and communicates with the RT-CareFlow REST API over Bearer JWT stored in `localStorage`.

### Login page (`/login`)

In Development mode: shows a user-picker dropdown populated from `/api/v1/auth/dev-users`. Selecting a user calls `/api/v1/auth/dev-token` and stores the JWT and user profile in `localStorage`.

---

### Series list (`/serie`)

Main operational screen. Paginated `AnalyticalTable` of all active treatment series.

**Filters:**
- Free-text search (name, rodné číslo, patient name)
- Date ranges: zahájení, CT sim, zakreslení
- User filters: stažení, konturace, plánování
- Quick toggles: **Urgentní OVS** (CT sim within 2 days), **K plánování** (ready to plan)
- Archive / deleted toggle

**Column highlights:**
- OVS urgency coloring (red when CT sim is imminent)
- Zakreslení missing indicator
- Workflow progress bar

**Actions:**
- **Nová série** — creates a patient + series in one dialog (acquires edit lock automatically)
- Row click → Series detail page

---

### Series detail (`/serie/:id`)

Detail view using `ObjectPage` layout with sections:

**Workflow** — step-by-step progress stepper. Role-aware action buttons:
- **Fyzik**: record stažení, konturace, plánování (opens date-time picker dialog)
- **Lékař**: record zakreslení

All workflow actions require an edit lock (acquired automatically on button click).

**Základní informace** — name, CT sim date, start date, OVS, zakreslení date, assigned users per step.

**Poznámka** — freeform note (edit via main edit dialog).

**Kurzy** — inline `KurzyEditor` for CRUD management of treatment courses within this series.

**Audit** — creation/modification timestamps and import history (shows which ARIA batch created each course).

---

### Patient list (`/pacienti`)

Patient-centric view of active series. Two table modes:
- **Standard** — one row per patient with their series
- **Souhrný** — summary view across patients

Filters: name, rodné číslo, date ranges.

---

### Statistics (`/statistiky`)

Three tabs:

1. **Plány** — pivot table: Fyzici/Lekari × Techniky with date range filter
2. **Přístroje a lokality** — bar charts of machine and location utilization
3. **Vytížení přístrojů** — device load charts

---

### Import inbox (`/importy`)

Three tabs:

1. **Ke zpracování** — pending records from ARIA with preview of what will be created (patient + course); bulk confirm or reject actions
2. **Historie záznamů** — processing history (confirmed, rejected, duplicate, error)
3. **Přijaté dávky** — CSV batch history with retry option for failed batches

**Import statuses:** `Prijato` → `Zpracovano` / `Duplicita` / `Zamitnuto` / `Chyba`

---

### LU Dashboard (`/lu-dashboard`)

Date-navigable daily dashboard for linear accelerator activity.

- **Date navigation** arrows with date selector
- **5 KPI cards:** Treatment patients, New setups, Pediatric patients, Stereotactic patients, Interrupted patients
- **ProgressChart** — stacked bar chart: completed vs. remaining appointments per machine
- **MachineSchedule** — grid of patient counts, first appointment time, last appointment time per machine

Data comes from ARIA via the `POST /public/v1/lu-aktivity` endpoint.

---

### Archive (`/archiv`)

Read-only view of archived series. Client-side filtering on:
- Rodné číslo
- Patient name
- Date ranges
- Technologie, technika, lokalita

Flattened one-row-per-course view.

---

### Codebooks (`/ciselnik`)

Admin CRUD for reference data. SegmentedButton switches between:
- **Urychlovače** (accelerators)
- **Techniky** (treatment techniques)
- **Lokality** (treatment locations)

Create / edit dialogs per category.

---

### User management (`/uzivatele`)

Admin-only. Manage system users.

- Filter by role (Lékař / Fyzik / Admin) and active/inactive
- Create user dialog: external ID (domain account), name, role, email, active flag
- Edit user dialog: same fields

---

## 8. Workflow stages

A `Serie` (treatment series) progresses through the following workflow steps:

| Step | Czech name | Field | Who records |
|---|---|---|---|
| 1 | CT Sim | `CtSimDatum` (date) | Set via PUT (admin/reception) |
| 2 | Stažení | `StazeniUzivatelId` + `StazenoDatumCas` | Fyzik |
| 3 | Konturace | `KonturaceUzivatelId` + `KonturaceDatumCas` | Fyzik |
| 4 | Zakreslení | `ZakresleniDatum` | Lékař |
| 5 | Plánování | `PlanovaniUzivatelId` + `PlanovaniDatumCas` | Fyzik |
| — | Zahájení | `ZahajeniDatum` (date) | Set via PUT |

**OVS** is a computed property: the last working day before `ZahajeniDatum`. It is not stored; it is recalculated on every read.

**WorkflowDto shape:**
```json
{
  "step1CtSim":    { "done": true, "datum": "2026-01-15" },
  "step2Stazeni":  { "done": true, "uzivatel": { "uzivatelID": 1031, "fullName": "Novák Petr" }, "datumCas": "2026-01-16T09:30:00" },
  "step3Konturace":{ "done": false, "uzivatel": null, "datumCas": null },
  "step4Zakresleni":{ "done": false, "datum": null },
  "step5Planovani":{ "done": false, "uzivatel": null, "datumCas": null },
  "stepZahajeni":  { "done": false, "datum": null },
  "completedSteps": 2,
  "totalSteps": 6,
  "zakresleniChybi": true,
  "planovatChybi": false,
  "supportsStageActions": true
}
```

---

## 9. Domain entities

### Entity-relationship diagram

```mermaid
erDiagram
    Pacient {
        int PacientID PK
        string RodneCislo
        string Prijmeni
        string Jmeno
    }
    Uzivatel {
        int UzivatelID PK
        string Prijmeni
        string Jmeno
        string Role
        string Email
        bool Aktivni
    }
    Serie {
        int SerieID PK
        int PacientID FK
        string Nazev
        date CtSimDatum
        int StazeniUzivatelID FK
        int KonturaceUzivatelID FK
        int PlanovaniUzivatelID FK
        int ZahajeniUzivatelID FK
        bool Archivovano
        bool Odstraneno
    }
    Kurz {
        int KurzID PK
        int SerieID FK
        string Nazev
        int LokalitaID FK
        int TechnikaID FK
        int UrychlovacID FK
        int PocetFrakci
        bool Naplanovano
        bool Overeno
        bool Aktivni
    }
    Lokalita {
        int LokalitaID PK
        string ExternalID
        string Nazev
        bool Aktivni
    }
    Technika {
        int TechnikaID PK
        string ExternalID
        string Nazev
        bool VyzadujeOvereni
        bool Aktivni
    }
    Urychlovac {
        int UrychlovacID PK
        string ExternalID
        string Nazev
        bool Aktivni
    }
    LuAktivita {
        int LuAktivitaID PK
        datetime AppointmentDateTime
        int DimPatientID
        string MachineId
        string AppointmentStatus
        bool IsAriaFeedAppointment
    }
    OutboxZaznam {
        int OutboxID PK
        int SerieID FK
        int UzivatelID FK
        string Action
        bool Delivered
    }
    ImportZaznam {
        int ImportZaznamID PK
        int ImportDavkaID FK
        string Zdroj
        int PacientID
        int SerieID
        string Stav
    }
    ImportDavka {
        int ImportDavkaID PK
        string Zdroj
        string Typ
        string DavkaID
        string Stav
    }
    PatientEditLease {
        int PatientId PK
        string Token
        string Holder
        datetime ExpiresAt
    }
    ApiKlic {
        int ApiKlicID PK
        string Name
        bool Aktivni
    }

    Pacient ||--o{ Serie : "1:N"
    Pacient ||--o| PatientEditLease : "1:1"
    Uzivatel ||--o{ Serie : "Stazeni"
    Uzivatel ||--o{ Serie : "Konturace"
    Uzivatel ||--o{ Serie : "Planovani"
    Uzivatel ||--o{ Serie : "Zahajeni"
    Uzivatel ||--o{ OutboxZaznam : ""
    Serie ||--o{ Kurz : "1:N"
    Serie ||--o{ OutboxZaznam : "1:N"
    Serie ||--o{ ImportZaznam : "1:N"
    Lokalita ||--o{ Kurz : "1:N"
    Technika ||--o{ Kurz : "1:N"
    Urychlovac ||--o{ Kurz : "1:N"
    ImportDavka ||--o{ ImportZaznam : "1:N"
```

---

### Pacient

| Field | Type | Notes |
|---|---|---|
| `PacientID` | int | PK |
| `RodneCislo` | CHAR(10) | Unique; Czech national ID (without `/`) |
| `LastName` | string | |
| `FirstName` | string | |
| `FullName` | string | Computed: `{LastName} {FirstName}` |

### Serie

| Field | Type | Notes |
|---|---|---|
| `SerieID` | int | PK |
| `PacientID` | int | FK → Pacient |
| `Name` | string | Treatment series label |
| `CtSimDatum` | DateOnly? | CT simulation date |
| `ZahajeniDatum` | DateOnly? | Treatment start date |
| `ZakresleniDatum` | DateOnly? | Prescription date |
| `Archivovano` | bool | |
| `Odstraneno` | bool | Soft delete |
| `Note` | string? | |
| Workflow step fields | various | See workflow section |

### Kurz (Course)

| Field | Type | Notes |
|---|---|---|
| `KurzID` | int | PK |
| `SerieID` | int | FK → Serie |
| `Name` | string | |
| `LokalitaID` | int? | FK → Lokalita |
| `TechnikaID` | int? | FK → Technika |
| `UrychlovacID` | int? | FK → Urychlovac |
| `Naplanovano` | bool | Planning confirmed |
| `Overeno` | bool | Treatment verified |
| `PocetFrakci` | int? | Fraction count |
| `Aktivni` | bool | Soft-delete flag |
| `Note` | string? | |

### Uzivatel (User)

| Field | Type | Notes |
|---|---|---|
| `UzivatelID` | int | PK |
| `ExternalID` | string | Domain account |
| `LastName` / `FirstName` | string | |
| `Role` | enum | `Lekar`, `Fyzik`, `Admin` |
| `Aktivni` | bool | |
| `Email` | string? | |

### LuAktivita (LU Activity / Appointment)

| Field | Type | Notes |
|---|---|---|
| `LuAktivitaID` | int | PK |
| `AppointmentDateTime` | DateTime | |
| `ActivityStartDateTime` | DateTime? | |
| `ActivityEndDateTime` | DateTime? | |
| `ActivityName` | string | ARIA activity name |
| `DimPatientID` | int | ARIA patient key |
| `AppointmentStatus` | string? | e.g. `Open`, `Complete` |
| `MachineId` | string | Accelerator ID |
| `IsAriaFeedAppointment` | bool | |

### Audit fields (on all entities via AuditableEntity)

`VytvorenoKym`, `VytvorenoDatumCas`, `ZmenenoKym`, `ZmenenoDatumCas`

---

## 10. OpenAPI / Swagger

| Document | URL / path |
|---|---|
| **Swagger UI — live (FHIR mode)** | http://127.0.0.1:5055/swagger/index.html |
| **Swagger UI — live (MSSQL mode)** | http://127.0.0.1:8080/swagger/index.html |
| **RT-CareFlow OpenAPI spec (static)** | [docs/fhir/rt-careflow-planning.openapi.json](docs/fhir/rt-careflow-planning.openapi.json) |
| **IRIS FHIR OpenAPI spec (static)** | [docs/fhir/iris-fhir.openapi.json](docs/fhir/iris-fhir.openapi.json) |
| **FHIR capability statement (live)** | http://127.0.0.1:52773/fhir/r4/metadata |

The Swagger UI exposes two docs via a dropdown:
- **Internal API** — all controllers (requires JWT in the Authorize dialog)
- **Public API** — external-facing endpoints (requires `X-Api-Key`)

The Swagger UI is **only available in Development environment** (`ASPNETCORE_ENVIRONMENT=Development`).

To use the static spec files in Bruno: **Import Collection → OpenAPI**. To browse online: paste into [editor.swagger.io](https://editor.swagger.io).

---

## 11. Bruno API collections

### What is Bruno?

[Bruno](https://www.usebruno.com/) is an open-source desktop API client (similar to Postman or Insomnia) that stores collections as plain `.bru` files on disk — no cloud sync, no account required. Collections live alongside the code and can be version-controlled normally.

**Install:** Download from [usebruno.com](https://www.usebruno.com/) or `winget install Bruno.Bruno`.

**Open a collection:** Launch Bruno → **Open Collection** → select the `bruno/` or `bruno-fhir/` folder.

**Select an environment:** Every collection has a **Local** environment (top-right dropdown) that pre-fills base URLs and variables. Always select it before running requests.

**Running a folder:** Right-click any folder → **Run** to execute all requests in sequence. Bruno shows pass/fail for each assertion defined in the `.bru` file.

**Variables:** Each request can read and write collection-level variables (`bru.setVar`, `bru.getVar`). Auth flows use this to pass the token between the login request and subsequent calls automatically.

---

Two Bruno collections are included for interactive API exploration.

### RT-CareFlow REST — `bruno/`

Requires the **Local** environment (`bruno/environments/Local.bru`) which sets `baseUrl`, `token`, `apiKey`, `pacientId`, `serieId`.

**Typical flow:**

1. `Auth / Get Dev Token` — posts `{ "uzivatelId": 1031 }` and stores the token automatically.
2. `Pacienti / Create Pacient` — creates a test patient, capture `pacientID`.
3. `Serie / Create Serie` — creates a series for that patient.
4. `Kurzy / Create Kurz` — adds a course to the series.
5. `Import / 1 ARIA - Poslat pacienta` — simulates an ARIA push to the import inbox.
6. `Import / 3 Seznam cekajicich` → `4 Potvrdit` — confirm the import.

**Available folders:** Auth, Pacienti, Serie, Kurzy, Codebooks, Statistics, Import, Public.

### IRIS FHIR — `bruno-fhir/`

Direct FHIR R4 requests to IRIS. Uses Basic auth and sequenced requests with built-in assertions. Select the **Local** environment before running.

---

## 12. Tests

### FHIR mapping unit tests

```powershell
$env:RTCAREFLOW_TEST_FHIR = '1'
dotnet test tests/FhirMapping/
```

Tests the encode/decode round-trip for all four resource types (Patient, CarePlan, ServiceRequest, Appointment) and verifies ID generation, extension serialization, and merge logic.

### Integration tests (requires running app)

```powershell
$env:RTCAREFLOW_TEST_APP     = 'http://127.0.0.1:5055'
$env:RTCAREFLOW_TEST_DATASET = 'rtcf-test-yourname'
node tests/fhir-backend.integration.mjs
```

Creates test data via the RT-CareFlow REST API and verifies that the corresponding FHIR resources appear in IRIS with the correct IDs, tags, and extensions. Uses an isolated dataset so it does not pollute production data.

### Build verification

```powershell
dotnet build RT-CareFlow.sln
```
