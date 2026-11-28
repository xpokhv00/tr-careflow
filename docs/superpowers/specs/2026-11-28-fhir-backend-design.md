# RT-CareFlow FHIR backend

RT-CareFlow will have a runnable branch with InterSystems IRIS for Health as the clinical store and SQLite for app state. SQL Server is the migration source. The existing API and frontend remain the way users operate RT-CareFlow. Bruno exercises the same clinical resources through FHIR R4.

## Storage design

An entirely FHIR-backed application would require custom resources or external services for sign-in roles, API keys, edit leases, and delivery queues. The selected FHIR and SQLite design keeps those functions in relational storage and makes clinical records accessible through standard FHIR endpoints. Existing SQL Server code serves as the baseline for workflow behavior and the migration input.

Migrate patients to `Patient`, series to `CarePlan`, courses to `ServiceRequest`, and LU scheduling activity to `Appointment` where the source describes an appointment. Preserve source identifiers, relationships, provenance, workflow flags, and timestamps. Use FHIR extensions with documented definitions for source fields that have no equivalent. A course can represent planned work. A source flag for planning or verification alone cannot establish that radiation was delivered. Preserve the confirmed synthetic names and rodné číslo from the local source in the local FHIR environment.

SQLite owns roles, API keys, edit leases, import and delivery queues, and internal codebooks. It may also hold a rebuildable clinical read projection for existing API joins, stable numeric routes, and dashboard queries. FHIR resource versions and references drive that projection. Clinical writes from RT-CareFlow go through FHIR transactions with version checks. The app refreshes the relevant records before serving clinical data so Bruno edits are visible. Store pending operations durably where a workflow spans FHIR and SQLite, with retry and reconciliation for interrupted writes. Use an RT-CareFlow resource identifier namespace to scope imports and reads on the shared IRIS server.

Direct Bruno writes use IRIS permissions and FHIR validation. They are administrative data edits. RT-CareFlow applies its own roles, edit leases, and notification rules when actions enter through its application API. The branch will document which paths exercise which rules.

## Migration and acceptance

Provide a rerunnable, read-only extraction from MSSQL, with a validation preview, an explicit apply step, and reconciliation counts across both stores. Keep identifiers stable on rerun. Preserve subsequent FHIR edits and report any conflicting source changes. Preserve the source database and test the target against a separate SQLite file and the dedicated FHIR dataset. Preserve pending delivery records for reconciliation during migration and keep delivery disabled during local tests.

The branch is ready when RT-CareFlow starts and operates without a SQL Server connection, migrated records are visible in its UI and API, and the existing clinical and operational workflows pass regression checks. Include a Bruno collection for metadata, searches and linked-resource reads, and create, update, and delete on disposable records. Verify a Bruno edit is visible through the RT-CareFlow API and an RT-CareFlow edit is visible through FHIR.
