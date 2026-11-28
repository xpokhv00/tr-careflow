# RT-CareFlow.Domain

The core model of the application: the entities of the radiotherapy workflow and the interfaces the
business logic needs from the outside world. It contains no database, web or file code.

The names of the entities and of their properties are Czech on purpose. They mirror the database and the
JSON contract given by the assignment (see [docs/assignment.md](../../docs/assignment.md) for a glossary).

## Structure

| Folder | Content |
| --- | --- |
| `Entities/` | `Pacient` (patient) → `Serie` (treatment series) → `Kurz` (course). Codebooks: `Uzivatel` (doctor or physicist), `Lokalita`, `Technika`, `Urychlovac`. Import inbox and its history: `ImportZaznam`, `ImportDavka`. Notifications waiting for delivery: `OutboxZaznam`. Machine activities from an external system: `LuAktivita`. API keys of external systems: `ApiKlic`. History of the legacy data migration: `LegacyMigrationRun`. |
| `Enums/` | `UzivatelRole` – doctor (`Lekar`) or physicist (`Fyzik`). |
| `Events/` | `WorkflowStepAssignedEvent` – a worker was assigned to a workflow step of a series. |
| `Interfaces/` | `IAppDbContext` (the database as a set of entity collections and a unit of work), `ICurrentUserService`, `IEmailSender`, `IWorkflowNotificationService`. They are implemented in `RT-CareFlow.Infrastructure`. |

Things worth knowing:

- `AuditableEntity` is the base class of the entities that record who created and changed them, and when.
  The stamps are written by the audit interceptor in the infrastructure project.
- `ILegacyTracked` marks the entities that can come from the old Access application. `LegacyID` holds the
  identifier of the record there, which makes the migration repeatable.
- `Serie.OVS` is the planning deadline: the last working day (Monday to Friday) before the treatment start.
- `Serie.EffectiveZakresleniDatum` is the date of the drawing stage: the date when the contours were drawn,
  or the day of the contouring for a series that has only the older contouring record.
- Closed sets of values are enums: `UzivatelRole`, `ImportStav`, `ImportDavkaStav`, `ImportDavkaTyp`,
  `LegacyMigrationStatus`, `LegacyMigrationSource`, `LegacySourceFormat`. They are stored in the database
  and sent in the JSON by name, so renaming a member changes both.

## Dependencies

- Project references: none.
- NuGet: `Microsoft.EntityFrameworkCore` – only for the `DbSet<T>` type used by `IAppDbContext`.

Dependencies point inwards only: `Domain` ← `Application` ← `Infrastructure` ← `Api`.
This project must never reference another project of the solution.

## Tests

The project has no test project of its own. The entities are exercised by the tests in
`tests/RT-CareFlow.Infrastructure.Tests`: the audit stamps of `AuditableEntity` in
`Persistence/AuditInterceptorTests.cs` and the legacy identifiers in the `LegacyMigration` tests.
`Serie.OVS` is not covered by an automated test yet.

```bash
dotnet test RT-CareFlow.sln
```
