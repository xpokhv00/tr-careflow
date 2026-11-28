# RT-CareFlow.Infrastructure

The technical side of the application: the SQL Server database, the background services, e-mail, the API
key check and the reader of Access database files. It implements the interfaces declared in
`RT-CareFlow.Domain` and `RT-CareFlow.Application`.

## Structure

| Folder | Content |
| --- | --- |
| `Persistence/` | `AppDbContext` – the EF Core mapping of the entities to the tables and columns given by the assignment. `AuditInterceptor` – writes who created and changed a record. `DatabaseInitialiser` – creates the database and runs `Scripts/schema.sql` and `Scripts/seed.sql` at startup. |
| `Services/` | `CsvImportService` – background service that reads CSV batches of patients from a shared folder into the import inbox. `OutboxDispatcherService` – background service that e-mails the queued workflow notifications. `WorkflowNotificationService` – queues a notification. `SmtpEmailSender` – sends e-mail. `CurrentUserService` – the name of the signed-in user. |
| `Middleware/` | `ApiKeyMiddleware` – checks the `X-Api-Key` header of requests to the public API (`/public/...`). |
| `LegacyMigration/` | `AccessLegacyDatasetReader` – reads the `.accdb` / `.mdb` file of the old application. `LegacyStartupMigration` – migrates the legacy files shipped with the API when it starts for the first time. |
| `DependencyInjection.cs` | `AddInfrastructure(configuration)` registers everything above. |

Things worth knowing:

- The database schema is created by SQL scripts, not by EF Core migrations. A schema change has to be made
  in `src/RT-CareFlow.Api/Scripts/schema.sql`, in `migrations/migration_step4_to_target.sql` and in
  `AppDbContext`.
- The background services create their own dependency injection scope for each piece of work
  (a delivery round, a CSV file).
- Only the SHA-256 hash of an API key is stored; `ApiKeyMiddleware.HashKey` computes it.

## Configuration

| Section | Used by |
| --- | --- |
| `ConnectionStrings:DefaultConnection` | `AppDbContext`, `DatabaseInitialiser` |
| `Import:Csv` | `CsvImportService` (`CsvImportOptions`) |
| `Smtp` | `SmtpEmailSender` |
| `LegacyMigration` | `LegacyStartupMigration` and the migration in the application project |

## Dependencies

- Project references: `RT-CareFlow.Domain`, `RT-CareFlow.Application`.
- Framework reference: `Microsoft.AspNetCore.App` (HTTP context, middleware, hosted services).
- NuGet: `Microsoft.EntityFrameworkCore.SqlServer`, `Microsoft.EntityFrameworkCore.Relational`,
  `JetDatabaseReader` (managed reader of Access files; Access does not have to be installed).

Dependencies point inwards only: `Domain` ← `Application` ← `Infrastructure` ← `Api`.
This project must not reference `Api`.

## Tests

`tests/RT-CareFlow.Infrastructure.Tests` (NUnit, Moq, FluentAssertions) runs against the real `AppDbContext`
on the EF Core in-memory provider (`TestSupport/TestDatabase.cs`). It covers:

- `AuditInterceptor`,
- `AccessLegacyDatasetReader` and `LegacyStartupMigration`,
- the migration rules and the migration request of the application project, which need a database.

The CSV import, the notification delivery, the e-mail sender, the API key check and the database
initialiser are not covered by automated tests yet. Behaviour that depends on SQL Server itself has to be
checked against a real database.

```bash
dotnet test tests/RT-CareFlow.Infrastructure.Tests
```
