# RT-CareFlow.Api

The ASP.NET Core 8 web API and the entry point of the backend. It wires the application together, exposes
the HTTP endpoints and ships the SQL scripts and the legacy data export.

## Structure

| Path | Content |
| --- | --- |
| `Program.cs` | Composition root: dependency injection, JSON options, JWT authentication, Swagger, CORS and the request pipeline. At startup it prepares the database and runs the legacy migration of the shipped files. |
| `Controllers/` | One controller per area, listed below. Controllers stay thin: they send a MediatR request and return the result. |
| `Middleware/` | `GlobalExceptionMiddleware` – turns a failed validation into HTTP 400, a missing record into 404 and any other exception into 500. |
| `Scripts/` | `schema.sql` (idempotent schema, applied at every start) and `seed.sql`. |
| `LegacyData/` | The SQL export of the old Access application, migrated at the first start. |
| `appsettings.json` | Default configuration. Every value can be overridden by an environment variable (`Section__Key`). |
| `Dockerfile` | Image of the API. |

## Endpoints

Internal API, used by the frontend. Every endpoint except the development sign-in needs a JWT bearer token.

| Controller | Route | Purpose |
| --- | --- | --- |
| `SerieController` | `api/v1/serie` | Work list, detail, create, update, archive and restore of series. |
| `KurzyController` | `api/v1/serie/{serieId}/kurzy` | Courses of a series. |
| `PacientiController` | `api/v1/pacienti` | Patients. |
| `CodebooksController` | `api/v1/codebooks` | Workers, locations, techniques and accelerators. |
| `StatisticsController` | `api/v1/statistics` | Workload statistics and the table of plans. |
| `ImportyController` | `api/v1/importy` | Operator side of the patient import: inbox, confirm, reject, batch history. |
| `LegacyMigrationController` | `api/v1/legacy-migration/runs` | Upload of legacy data and the history of migration runs. |
| `ExportController` | `api/v1/export` | CSV and Excel exports of series and patients. |
| `AuthController` | `api/v1/auth` | Development-only sign-in (`dev-token`, `dev-users`); answers 404 outside of Development. |

Public API, used by external systems. It needs an API key in the `X-Api-Key` header.

| Controller | Route | Purpose |
| --- | --- | --- |
| `PublicController` | `public/v1` | Read series and patients, receive machine activities (`lu-aktivity`) and patients to import (`import/pacienti`). |

JSON is camelCase, enums are sent by name and `null` values are left out.
In Development, Swagger UI is at `/swagger` with two documents: *internal* and *public*.

## Run

The API needs a SQL Server; the connection string is `ConnectionStrings:DefaultConnection`.
The commands for a local start, with the database, are in the [root README](../../README.md).

## Dependencies

- Project references: `RT-CareFlow.Application`, `RT-CareFlow.Infrastructure`.
- NuGet: `Microsoft.AspNetCore.Authentication.JwtBearer`, `Swashbuckle.AspNetCore`,
  `CsvHelper` and `ClosedXML` (exports).

Dependencies point inwards only: `Domain` ← `Application` ← `Infrastructure` ← `Api`.
Nothing references this project.

Two controllers, `ExportController` and `PublicController`, read the database through `AppDbContext`
directly instead of sending a MediatR request.

## Tests

The project has no test project of its own and no automated endpoint tests. The request collection in
`bruno/` has a request for every endpoint and is used to try the API by hand.

```bash
dotnet build RT-CareFlow.sln
dotnet test RT-CareFlow.sln
```
