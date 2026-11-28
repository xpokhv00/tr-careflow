# RT-CareFlow.Application

The use cases of the application. Every operation is a MediatR request (a command or a query) with a
handler; the API and the background services only send these requests. The project knows the database only
through `IAppDbContext` and has no web or file-system code.

## Structure

| Folder | Content |
| --- | --- |
| `Commands/` | Requests that change data: series, courses, patients, codebooks and the import of patients from external systems. |
| `Queries/` | Requests that read data: lists, details, statistics, import inbox and history. |
| `Handlers/` | One handler per request. `ImportHandlers.cs` also contains `ImportParsing`, the validation of received import records and the CSV parser. |
| `Validators/` | FluentValidation rules for the commands. |
| `DTOs/` | The shapes returned by the API (records). Their property names are the JSON contract. |
| `Mapping/` | Entity → DTO conversion. `WorkflowMapper` derives the workflow of a series — four counted stages: download, drawing of the contours, planning and treatment start — and its warnings. |
| `Common/` | `ValidationBehaviour` (runs the validators before every handler), the application exceptions, `Paging`, and the appointment feed of the treatment machines: `LuActivityCatalog` (the accepted activities and statuses), `LuAppointmentBatchValidator` and `ILuAppointmentBatchWriter`. |
| `LegacyMigration/` | Taking over the data of the old Access application: the neutral data model (`Model/`), reading of the SQL export and mapping of Access tables (`Reading/`), the migration rules (`LegacyDatasetMigrator`), the run report (`Reporting/`) and the requests to run a migration and list the runs. See [docs/legacy-migration.md](../../docs/legacy-migration.md). |
| `DependencyInjection.cs` | `AddApplication()` registers the handlers, validators and migration services. |

How a request flows:

```
controller or background service
  → ISender.Send(command or query)
  → ValidationBehaviour (throws ValidationException → HTTP 400)
  → handler (uses IAppDbContext)
  → DTO
```

A command handler throws `KeyNotFoundException` when the record to change does not exist; the API turns it
into HTTP 404. A query for a missing record returns `null`.

The handlers that change the workflow of a series (`CreateSerieHandler`, `UpdateSerieHandler`,
`RecordSerieWorkflowStageHandler`) check the role of the signed-in user with `SerieWorkflowPermissions` and
throw `ForbiddenException` (HTTP 403). Saving a change of a patient who is being edited by somebody else
throws `PatientLockedException` (HTTP 423).

## Dependencies

- Project references: `RT-CareFlow.Domain`.
- NuGet: `MediatR`, `FluentValidation` (with the dependency injection extensions),
  `Microsoft.EntityFrameworkCore` (queries over `IAppDbContext`). `CsvHelper` and `ClosedXML` are referenced
  by the project file but not used by the code of this project.

Dependencies point inwards only: `Domain` ← `Application` ← `Infrastructure` ← `Api`.
This project must not reference `Infrastructure` or `Api`.

## Tests

`tests/RT-CareFlow.Application.Tests` (NUnit, Moq, FluentAssertions) covers the parts of the legacy
migration that need no database: the SQL script parser and reader, the Access table mapping, the record
conversions and the birth number rules.

The migration rules themselves and the request that runs a migration need a database. They are tested in
`tests/RT-CareFlow.Infrastructure.Tests` against the real `AppDbContext` on the EF Core in-memory provider.

The handlers for series, courses, patients, codebooks, statistics and the patient import are not covered by
automated tests yet.

```bash
dotnet test tests/RT-CareFlow.Application.Tests
```
