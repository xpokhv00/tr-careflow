# Legacy data migration

RT-CareFlow replaces an old Microsoft Access application ("Plánování radioterapie").
This document explains how the data of that application gets into RT-CareFlow.

## In short

- The backend accepts the old data in two formats:
  - the **Access database** itself (`.accdb` or `.mdb`), or
  - the **SQL export scripts** (`.sql` / `.txt` files with `INSERT INTO … VALUES …` statements).
- On the first start the API imports the export shipped in `src/RT-CareFlow.Api/LegacyData/`.
  A fresh environment therefore already contains all old patients, series, courses, staff and codebooks.
- An operator can upload newer data at any time (`POST /api/v1/legacy-migration/runs`, or the *Migrace* page).
- The migration is **repeatable**. Running it again adds only what is new and updates what changed in the
  old system. It never creates duplicates and never overwrites a record that somebody edited in RT-CareFlow.
- Every run is stored with counters and a list of problems found in the old data.

## Supported sources

### Access database

One file per run. It is read with a managed library, so Access does not have to be installed and the API
can run on Linux. The file is only read; uploads are copied to a temporary file that is deleted afterwards.

| Access table | Becomes |
| --- | --- |
| `TBL_Urychlovac` | `Urychlovac` |
| `TBL_Technika` (`Overeni` → `VyzadujeOvereni`) | `Technika` |
| `TBL_Lokalita` | `Lokalita` |
| `TBL_Fyzik` | `Uzivatel` with role `Fyzik` |
| `TBL_Lekar` | `Uzivatel` with role `Lekar` |
| `TBL_Pacient_nove_reseni` | `Pacient` **and** `Serie` (see below) |
| `TBL_Kurz_nove_reseni` | `Kurz` |

In Access one row of `TBL_Pacient_nove_reseni` is a patient and a series at the same time.
The migration splits it:

- Rows with the same birth number (`RC`) are **one patient** with several series.
  The patient takes the name from the row with the lowest `ID`; if another row spells the name differently,
  a `NameMismatch` warning is reported.
- Every row becomes **one series**:

  | Access column | `Serie` column |
  | --- | --- |
  | `ID` | `LegacyID` |
  | `Simulace` | `CtSimDatum` |
  | `ID_fyzik_stazeno` | `StazeniUzivatelID` |
  | `ID_lekar` | `KonturaceUzivatelID` |
  | `Zahajeni` | `ZahajeniDatum` |
  | `Zakresleno` | `ZakresleniDatum` |
  | `ID_fyzik` | `PlanovaniUzivatelID` |
  | `Archivovano`, `Odstraneno`, `Poznamka` | same names |
  | `Vytvoreno` | `VytvorenoDatumCas` |

- Access names only the courses (`C2.1`). The series name is the part before the dot (`C2`), taken from the
  first course of the series. A series without courses is named `C1`.

### SQL export scripts

Any number of `.sql` / `.txt` files in one run. The scripts are **parsed, never executed** — only
`INSERT INTO table (columns) VALUES (…)` statements are read, everything else (`SET IDENTITY_INSERT`, `GO`,
comments) is ignored. Files must be UTF-8.

Known tables: `Urychlovac`, `Technika`, `Lokalita`, `Fyzik`, `Lekar`, `Pacient`, `Serie`, `Kurz`, with the
columns of the first MSSQL design of the assignment (for example `Serie.FyzikStazeniID`,
`Serie.LekarKonturaceID`, `Serie.FyzikPlanovaniID`). Data for any other table is skipped with an
`UnknownTable` warning.

## Rules

### Identifiers

Old identifiers are not reused as primary keys. Every migrated row gets a new key and remembers the old one
in the column `LegacyID` (`Uzivatel`, `Pacient`, `Lokalita`, `Technika`, `Urychlovac`, `Serie`, `Kurz`).
All references are re-pointed to the new keys.

The old system has separate `Fyzik` and `Lekar` tables whose identifiers overlap. They are merged into
`Uzivatel`, so for users the old identifier is unique only together with the role.

### Repeating the migration

For each old record the migration looks for the matching row here:

1. the row with the same `LegacyID`;
2. otherwise a row that is clearly the same thing and has no `LegacyID` yet — a patient with the same birth
   number, a series of that patient with the same name, a single user with the same role and name, or a
   codebook item / course with the same key and name. Such a row is linked instead of duplicated.

Then:

| Situation | Result |
| --- | --- |
| No matching row | **created** |
| Matching row already has the same values | **unchanged** |
| Values differ and nobody but the migration touched the row | **updated** |
| Values differ and the row was created or edited by a user here | **skipped**, values here are kept, `KeptExistingValues` warning |

"Touched by the migration" is decided from the audit columns: the migration writes `LEGACY` to
`VytvorenoKym` / `ZmenenoKym`. A later change by `SYSTEM` (a script, for example the seed that gives the
accelerators their ARIA machine ids) does not count as an edit by a person.

### Dates and times

- The old system stores local time. `Vytvoreno` is converted from `Europe/Prague` to UTC (RT-CareFlow stores
  UTC). The time zone is configurable.
- The old system records **who** did the steps *staženo*, *konturace* and *plánuje*, but not **when**.
  RT-CareFlow treats a step as done only when it has both. A step with a person therefore gets the time of the
  migration (the SQL export uses `SYSDATETIME()` for the same reason) and keeps it on later runs.
  A step without a person has no timestamp.

### Validation

A record that cannot be stored is skipped and reported; the rest of the run continues.

| Code | Severity | Meaning |
| --- | --- | --- |
| `InvalidBirthNumber` | Error | Birth number is not 10 digits (a slash and spaces are removed first). The patient is skipped. |
| `OrphanedRecord` | Error | The parent (patient of a series, series of a course) does not exist or was skipped. |
| `MissingRequiredValue` | Error | A mandatory value (name, identifier) is empty. |
| `InvalidValue` | Error | A value has the wrong type, or the birth number already belongs to another patient. |
| `DuplicateLegacyId` | Error | The same old identifier appears twice; only the first record is used. |
| `MissingReference` | Warning | A reference to a missing codebook item or staff member was left empty. |
| `NameMismatch` | Warning | Rows of one patient disagree on the name. |
| `ValueTruncated` | Warning | A text was longer than the column and was shortened. |
| `KeptExistingValues` | Warning | The row here was changed by a user and was not overwritten. |
| `UnknownTable` | Warning | The source contains a table the migration does not know. |

Staff may have an empty first name: the old data contains the pseudo-physicist `Zrušeno`, which is assigned
to cancelled plans and must be kept.

## How to run it

### Automatically at startup

When the API starts it looks into the folder `LegacyMigration:Startup:SourceFolder` (default `LegacyData`,
next to the application binaries). If the folder contains exactly one Access database, that file is used;
otherwise all `.sql` files are used, in name order. The import runs only while no successful run is stored,
so restarting the API does nothing. A failure is logged and does not stop the API.

The order at startup is: schema → legacy import → seed. The seed gives the accelerators LU1–LU5 their ARIA
machine ids (`ExternalID`) by name, preferring the active machine, and it creates LU1–LU5 when they are
missing. It therefore has to run after the import; with the startup import switched off, the seed creates
LU1–LU5 itself and a later upload of the old data adds the old accelerators next to them.

The repository ships the official export of the old system in `src/RT-CareFlow.Api/LegacyData/`.

### Through the API

```
GET  /api/v1/legacy-migration/runs                 history, newest first
POST /api/v1/legacy-migration/runs?dryRun=true     report only, saves nothing
POST /api/v1/legacy-migration/runs                 migrate
```

`POST` takes `multipart/form-data` with the files in the field `files` and needs a JWT (`Authorization: Bearer …`).

```bash
curl -X POST "http://localhost:5000/api/v1/legacy-migration/runs?dryRun=true" \
  -H "Authorization: Bearer $TOKEN" \
  -F "files=@planovani.accdb"
```

The response has the status (`Completed`, `CompletedWithIssues`, `Failed`), the counters per table
(`read`, `created`, `updated`, `unchanged`, `skipped`) and the list of issues. A file that cannot be read
gives the status `Failed` with `errorMessage`; nothing is saved in that case. Unsupported file types and a
request without files give HTTP 400.

All data of one run is saved in a single database transaction together with the history entry: either the
whole run is saved or nothing is.

Ready-made requests are in the Bruno collection, folder `Legacy Migration`.

### Configuration

```json
"LegacyMigration": {
  "SourceTimeZone": "Europe/Prague",
  "Startup": { "Enabled": true, "SourceFolder": "LegacyData" }
}
```

## Where the code is

| Part | Location |
| --- | --- |
| Common dataset model | `src/RT-CareFlow.Application/LegacyMigration/Model` |
| SQL script parser and reader | `src/RT-CareFlow.Application/LegacyMigration/Reading/SqlScripts` |
| Access table mapping | `src/RT-CareFlow.Application/LegacyMigration/Reading/Access` |
| Access file reader | `src/RT-CareFlow.Infrastructure/LegacyMigration/AccessLegacyDatasetReader.cs` |
| Migration rules | `src/RT-CareFlow.Application/LegacyMigration/LegacyDatasetMigrator.cs` |
| Command, handler, history | `src/RT-CareFlow.Application/LegacyMigration/RunLegacyMigrationCommand.cs` |
| Startup import | `src/RT-CareFlow.Infrastructure/LegacyMigration/LegacyStartupMigration.cs` |
| HTTP endpoint | `src/RT-CareFlow.Api/Controllers/LegacyMigrationController.cs` |
| Schema (`LegacyID`, `LegacyMigrationRun`) | `src/RT-CareFlow.Api/Scripts/schema.sql` |
| Tests | `tests/**/LegacyMigration` |

To support another source format, implement `ILegacyDatasetReader` (turn the files into a `LegacyDataset`)
and register it in dependency injection. The migration rules stay the same.

## Known limits

- Birth numbers must have 10 digits, as everywhere else in RT-CareFlow. Nine-digit numbers (people born
  before 1954) are reported as `InvalidBirthNumber`.
- The unique indexes on `LegacyID` are filtered indexes. A session that modifies these tables needs
  `SET QUOTED_IDENTIFIER ON` — the application default; with `sqlcmd` pass `-I`.
- A development database that was filled by the earlier hand-written `migration_data.sql` script uses other
  user identifiers. Patients, series, codebooks and courses of such a database are recognised and linked,
  users only when their role and name are unique. The simplest fix is to recreate that database.
- Password-protected Access databases are not supported.
- While somebody is editing a patient in the application, a migration run that would change that patient
  fails with the lock message (HTTP 423) and saves nothing. Run it again when the edit is finished.
- The migration trusts the file it is given. Importing an older export after a newer one brings the older
  values back for rows that nobody has edited in RT-CareFlow. Use the dry run first: it shows how many rows
  would be updated.
