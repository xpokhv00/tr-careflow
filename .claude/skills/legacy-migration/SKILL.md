---
name: legacy-migration
description: Work on or operate the migration of data from the old Microsoft Access application into RT-CareFlow - import an .accdb file or the SQL export, explain a migration report or issue code, add a legacy column, table or source format, or debug why an old record was skipped, duplicated or not updated.
---

# Legacy data migration

Full description: `docs/legacy-migration.md`. Assignment background: `docs/assignment.md`.

## Mental model

```
files (.accdb | .sql/.txt)
   -> ILegacyDatasetReader            one per format, returns a LegacyDataset + issues found while reading
        SqlScriptLegacyDatasetReader  (Application)  parses INSERT ... VALUES, never executes SQL
        AccessLegacyDatasetReader     (Infrastructure) reads tables, AccessTableMapper (Application) maps them
   -> LegacyDatasetMigrator           the rules; stages changes on the DbContext, saves nothing itself
   -> RunLegacyMigrationHandler       one SaveChanges for data + history row, or discards for a dry run
```

Entry points: `POST /api/v1/legacy-migration/runs[?dryRun=true]` (multipart field `files`) and
`LegacyStartupMigration` (imports `LegacyData/` on the first start).

## Invariants - do not break these

1. **Repeatable.** A legacy record always maps to the same row through `LegacyID` (for `Uzivatel`:
   `Role` + `LegacyID`). Running the same input twice must report everything as `unchanged`.
2. **Never overwrite people's work.** Only rows whose audit columns say `LEGACY` (created by the migration
   and not edited by anyone since) may be updated; otherwise keep the row and report `KeptExistingValues`.
3. **All or nothing.** Everything of one run, including the history row, goes through a single
   `SaveChangesAsync`. A dry run and a failed run save no data.
4. **Bad rows do not stop the run.** Skip the record, report an issue with a stable `LegacyIssueCode`,
   continue. Children of a skipped parent are skipped as `OrphanedRecord`.
5. **SQL is data.** Uploaded scripts are tokenised and read; nothing from them is ever executed.
6. **Time.** Legacy timestamps are local (`LegacyMigration:SourceTimeZone`) and are stored as UTC.
   A workflow step with a person but no legacy timestamp gets the migration time once and keeps it.

## Common tasks

**A new legacy column on an existing table**
1. Add it to the record in `Model/LegacyDataset.cs`.
2. Read it in both readers: `SqlScriptLegacyDatasetReader.Map...` and `AccessTableMapper.Map...`
   (use the tolerant `LegacyRecord.GetText/GetInt/GetFlag/GetDate/GetDateTime` getters - a missing column
   yields `null` or the fallback).
3. Apply it in `LegacyDatasetMigrator` with `changes.Set(current, desired, assign)` so create, update and
   "unchanged" detection all use the same line. References to other rows use `changes.SetReference`.
4. Add the target column if needed (see the `backend-feature` skill for the schema steps).
5. Tests: reader mapping test + migrator test for create and for update.

**A new source format** - implement `ILegacyDatasetReader` (`CanRead` by extension, `ReadAsync` returning a
`LegacyDataset`), register it in DI, add the extension to `LegacyStartupMigration` if it should be picked
up at startup. The migrator needs no change.

**A new validation rule** - add a constant to `LegacyIssueCode`, report with `report.Reject(...)` (skips the
record) or `report.Warn(...)` (record is migrated), document the code in `docs/legacy-migration.md`, and
add the Czech label in the frontend mapping of issue codes.

**"Why was record X skipped / not updated?"** - run a dry run with the same file and read the issues for
that `legacyId`; then check the row's `LegacyID`, `VytvorenoKym`, `ZmenenoKym` in the database.

## Verifying a change

```bash
dotnet test RT-CareFlow.sln --filter "FullyQualifiedName~LegacyMigration"
```

Unit tests use the in-memory provider, which does not enforce SQL Server constraints. After changing the
migrator, the schema or a reader, also run against a real database (skill `run-rt-careflow`):

1. start with an **empty** database -> the startup run must be `Completed` with 116 patients, 116 series,
   96 courses, 70 users, 10 accelerators, 9 techniques, 22 locations created;
2. upload the same scripts again -> every counter must be `unchanged`;
3. upload the Access database with `dryRun=true`, then for real, then once more -> the second real run must
   be all `unchanged`; the three test rows with short birth numbers and the orphaned course are reported.

The test `ReadAsync_ExportShippedWithTheApplication_ReadsEveryRecordWithoutIssues` pins the counts of the
shipped export; update it only when the files in `src/RT-CareFlow.Api/LegacyData/` really change.

## Data care

The legacy files contain patient names and birth numbers. Do not paste them into logs, issues, commit
messages or external services, and do not commit Access databases to the repository.
