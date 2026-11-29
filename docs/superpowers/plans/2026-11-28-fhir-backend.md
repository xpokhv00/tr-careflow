# RT-CareFlow FHIR Backend Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans for the task checks.

**Goal** Run RT-CareFlow with IRIS R4 and SQLite, migrate its current MSSQL data, and demonstrate two-way edits with Bruno.

**Architecture** FHIR owns clinical resources. SQLite stores application state and the clinical read projection used by existing EF queries. FHIR writes use versioned transactions, and a persisted write journal allows the app to resume an interrupted publish.

**Tech stack** .NET 8, EF Core 8, SQLite, InterSystems IRIS FHIR R4, Bruno CLI.

**Spec** [RT-CareFlow FHIR backend](../specs/2026-11-28-fhir-backend-design.md)

## Global constraints

- Keep the current public and internal RT-CareFlow API contracts and local authentication behavior.
- Configure MSSQL as migration input. FHIR mode starts independently of MSSQL.
- Preserve the source database and subsequent target edits.
- Namespace imports and smoke test resources on the local FHIR server.

## Review focus

- An interrupted write can resume without overwriting a concurrent external FHIR edit.
- Repeat migration retains stable IDs and reports edited target records.
- Czech identifiers, Unicode names, null dates, and nullable lookup references round-trip.
- Linked and unlinked ARIA appointment records stay usable in dashboard queries.
- Bruno may manipulate disposable resources and show a versioned edit through the app.

## 1. SQLite runtime and migration source

- [x] Add SQLite selection to `Infrastructure/DependencyInjection.cs`, provider-specific initialization, and SQLite implementations of the patient lease and LU batch locking paths in `Infrastructure/Persistence`.
- [x] Run `dotnet build RT-CareFlow.sln` and start the API on its own port and SQLite file. Check the dev-auth endpoint and verify that the existing SQL Server checkout was untouched.
- [x] Build a migration runner with an explicit source connection string, target mode, preview, stable local identities, and read-only source access. Reconcile source and target counts.

## 2. FHIR representation and HTTP transport

- [x] Implement `Fhir/ClinicalResourceCodec.cs` for Patient, CarePlan, ServiceRequest and Appointment in both directions. Keep conventional fields in standard elements and document RT-CareFlow-specific extensions. Validate reference identity and round-trip synthetic Unicode, dates, and absent fields.
- [x] Implement `Fhir/FhirClient.cs` for a filtered, paginated snapshot and versioned transactions. Verify successful and rejected transactions against local IRIS with isolated test identifiers.

## 3. FHIR mode integration

- [x] Add a projection coordinator in `Infrastructure/Fhir/ClinicalSync.cs` and a versioned write journal in `AppDbContext`. Capture clinical changes at the EF save boundary. Refresh FHIR before reading clinical data. Replay a journal record after a restart and surface mismatched versions without losing the FHIR state.
- [x] Verify patient, series, course, public import and LU workflows against a separate FHIR dataset and SQLite file. Verify startup and clinical queries with no MSSQL configuration.

## 4. Bruno and end-to-end checks

- [x] Add a `bruno-fhir` collection with metadata, linked resource reads, and disposable patient CRUD. Run it against local IRIS with the Local environment.
- [x] Migrate twice, compare counts and check for duplicates. Edit a disposable resource through Bruno, read it using the app API, then update it through the app and verify it through FHIR. Run the backend and frontend builds and record commands for replication.
