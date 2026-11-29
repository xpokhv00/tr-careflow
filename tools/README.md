# Migration Tools

## AccessMigration — Access → MSSQL / FHIR

Reads a legacy `.accdb` database (the original Access-based radiotherapy planning app),
transforms the data to domain entities, and writes them to the target database.

Two write modes are supported — set at least one with `--apply`:

| Mode | What to set | FHIR/IRIS required? |
|------|-------------|---------------------|
| **MSSQL** (recommended) | `ConnectionStrings__DefaultConnection` | No |
| **SQLite + FHIR** (legacy) | `ConnectionStrings__Sqlite` | Yes |

Both variables can be set together to populate both targets in the same run.

### Prerequisites

1. **Windows only.** The tool uses `System.Data.OleDb` which requires the Windows ACE driver.
2. **Microsoft Access Database Engine 2016 Redistributable (64-bit)** must be installed.
   Download: <https://www.microsoft.com/en-us/download/details.aspx?id=54920>
3. **MSSQL mode:** SQL Server must be reachable (the main app's container is sufficient).
4. **SQLite+FHIR mode:** IRIS FHIR R4 instance must also be reachable.

---

### Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `RTCAREFLOW_ACCESS_SOURCE` | **Yes** | — | Absolute path to the `.accdb` file |
| `ConnectionStrings__DefaultConnection` | For MSSQL mode | — | SQL Server connection string (same format as `appsettings.Development.json`) |
| `ConnectionStrings__Sqlite` | For SQLite+FHIR mode | — | SQLite connection string, e.g. `Data Source=C:\path\to\rt-careflow.db` |
| `Fhir__BaseUrl` | No | `http://127.0.0.1:52773/fhir/r4` | IRIS FHIR R4 base URL *(SQLite mode only)* |
| `Fhir__Dataset` | No | `rtcareflow-local` | Dataset tag written to every resource *(SQLite mode only)* |
| `Fhir__Username` | No | `SuperUser` | IRIS basic-auth username *(SQLite mode only)* |
| `Fhir__Password` | No | `SYS` | IRIS basic-auth password *(SQLite mode only)* |

---

### Usage

#### Preview (read-only, writes nothing)

```bat
cd tools\AccessMigration

set RTCAREFLOW_ACCESS_SOURCE=C:\path\to\Plánování radioterapie hackathon.accdb

dotnet run
```

Prints source counts. In SQLite+FHIR mode it also reports how many FHIR resources are
missing vs already present. Nothing is written.

#### Apply — MSSQL mode (recommended)

Writes all data directly to the SQL Server database. No FHIR/IRIS container needed.

```bat
set RTCAREFLOW_ACCESS_SOURCE=C:\path\to\Plánování radioterapie hackathon.accdb
set ConnectionStrings__DefaultConnection=Server=127.0.0.1,1433;Database=RTCareFlow;User Id=sa;Password=RTCareFlow_Pass1!;TrustServerCertificate=True;

dotnet run -- --apply
```

What happens on `--apply` (MSSQL mode):

1. All Access tables are read via OleDb.
2. The MSSQL database schema is created if it doesn't exist yet (`EnsureCreated`).
3. Codebook rows (`Uzivatel`, `Lokalita`, `Technika`, `Urychlovac`) are written first.
4. `Pacient` rows are written next.
5. `Serie` rows (FK → `Pacient`, `Uzivatel`) are written.
6. `Kurz` rows (FK → `Serie`, codebooks) are written last.
7. All writes are idempotent — rows that already exist in MSSQL are skipped.

#### Apply — SQLite + FHIR mode (legacy)

```bat
set RTCAREFLOW_ACCESS_SOURCE=C:\path\to\Plánování radioterapie hackathon.accdb
set ConnectionStrings__Sqlite=Data Source=C:\path\to\rt-careflow.db

dotnet run -- --apply
```

What happens on `--apply` (SQLite+FHIR mode):

1. All Access tables are read via OleDb.
2. Codebook rows (`Uzivatel`, `Lokalita`, `Technika`, `Urychlovac`) are written directly to SQLite.
3. Clinical resources (`Pacient` → `Patient`, `Serie` → `CarePlan`, `Kurz` → `ServiceRequest`)
   are encoded as FHIR JSON and pushed to IRIS in batches of 100.
4. The full FHIR dataset is pulled back and written into SQLite as the read-projection.
5. Every imported endpoint is recorded in the `AccessMigrationRecord` SQLite table so
   subsequent runs skip already-imported records (idempotent).

---

### ID mapping from the old schema

| Old table | Old PK | New entity | New PK | Offset |
|---|---|---|---|---|
| `Fyzik` | `FyzikID` | `Uzivatel` | `UzivatelID` | +1000 |
| `Lekar` | `LekarID` | `Uzivatel` | `UzivatelID` | +2000 |
| `Pacient` | `PacientID` | `Pacient` | `PacientID` | — |
| `Serie` | `SerieID` | `Serie` | `SerieID` | — |
| `Kurz` | `KurzID` | `Kurz` | `KurzID` | — |

The old `Serie.OVSDatum` column (CT simulation date) maps to `Serie.CtSimDatum`.
In the current schema `OVS` is a computed property (previous working day before `ZahajeniDatum`)
and is an entirely different concept.

---

### Re-running / starting fresh

The tool is fully idempotent — running `--apply` multiple times on the same SQLite file
and FHIR dataset is safe; existing records are skipped.

To start from scratch:

1. Delete the SQLite file (or use a new path in `ConnectionStrings__Sqlite`).
2. Clear the FHIR dataset in IRIS, or change `Fhir__Dataset` to a new name.

---

## FhirMigration — MSSQL → FHIR

Migrates data from an existing SQL Server (MSSQL) deployment to IRIS FHIR R4 + SQLite.
Used when the data was already imported into MSSQL via the legacy `migration_data.sql` script.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `RTCAREFLOW_MIGRATION_SOURCE` | **Yes** | SQL Server connection string |
| `ConnectionStrings__Sqlite` | For `--apply` only | SQLite connection string |
| `Fhir__BaseUrl` / `Fhir__Dataset` / `Fhir__Username` / `Fhir__Password` | No | Same defaults as AccessMigration |

### Usage

```bat
cd tools\FhirMigration

set RTCAREFLOW_MIGRATION_SOURCE=Server=127.0.0.1;Database=RTCareFlow;User Id=sa;Password=...

dotnet run          # preview
dotnet run -- --apply   # write
```
