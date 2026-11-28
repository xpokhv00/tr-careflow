---
name: backend-feature
description: Add or change backend behaviour in RT-CareFlow (.NET 8, MediatR, EF Core, SQL Server) the way this repository does it - layers, commands and handlers, schema script, XML docs, NUnit tests. Use for any change under src/ or tests/, including new endpoints, entities, columns, validators and background services.
---

# Backend changes in RT-CareFlow

Read `docs/backend-coding-guidelines.md` first; it is the rulebook. This skill is the map and the checklist.

## Where things go

```
src/RT-CareFlow.Domain          entities, enums, events, interfaces (IAppDbContext, ICurrentUserService ...)
src/RT-CareFlow.Application     use cases: Commands/, Queries/, Handlers/, Validators/, DTOs/, Mapping/,
                                LegacyMigration/ (feature folder - the preferred layout for new features)
src/RT-CareFlow.Infrastructure  EF Core (Persistence/AppDbContext, AuditInterceptor, DatabaseInitialiser),
                                background services, file and e-mail adapters, DI registration
src/RT-CareFlow.Api             controllers, middleware, Program.cs, Scripts/*.sql, LegacyData/, appsettings.json
tests/RT-CareFlow.*.Tests       one NUnit project per production project
```

Dependencies point inwards only: Domain <- Application <- Infrastructure <- Api.

## A typical feature, step by step

1. **Domain** - add or extend the entity. Auditable entities derive from `AuditableEntity`
   (the `AuditInterceptor` fills who/when on save).
2. **Schema** - add idempotent DDL to `src/RT-CareFlow.Api/Scripts/schema.sql` (it runs on every start, so
   guard each statement with `IF NOT EXISTS` / `IF COL_LENGTH(...) IS NULL`), mirror it in
   `migrations/migration_step4_to_target.sql`, and map it in `AppDbContext.OnModelCreating`.
   There are no EF migrations in this project.
3. **Application** - a `record` command or query implementing `IRequest<T>`, a handler, a FluentValidation
   validator when input needs checking (validators run automatically through `ValidationBehaviour` and
   produce HTTP 400), and DTO records. Handlers use `IAppDbContext`, never the concrete context.
   Put a new feature in its own folder like `LegacyMigration/`.
4. **Infrastructure** - adapters for anything outside the process (files, e-mail, external formats);
   register services in `DependencyInjection.cs`; bind settings with the options pattern.
5. **Api** - a thin controller that only translates HTTP to a MediatR request. Internal endpoints live
   under `/api/v1` with `[Authorize]`; endpoints for external systems under `/public/v1` (API key).
   Errors: `ValidationException` -> 400, `KeyNotFoundException` -> 404 (see `GlobalExceptionMiddleware`).
6. **Contract** - when a controller, DTO, command or enum changed, regenerate the OpenAPI files and the
   frontend types: `cd frontend && npm run api:generate`, then fix what `npm run typecheck` reports.
   Rules for an accurate contract are in `docs/api-contract.md`.
7. **Tests** - NUnit + Moq + FluentAssertions, named `Method_Scenario_ExpectedResult`, Arrange/Act/Assert.
   Database-backed logic runs against the real `AppDbContext` on the in-memory provider via
   `tests/RT-CareFlow.Infrastructure.Tests/TestSupport/TestDatabase.cs`; build data with builders.
8. **Docs** - update the project `README.md`, the root `README.md` and `docs/` when behaviour, endpoints or
   settings change; add a request to the Bruno collection (`bruno/`) for a new endpoint.

## Rules that are easy to miss

- English names and comments. Only the given domain words stay Czech (`Pacient`, `Serie`, `Kurz`,
  `Uzivatel`, `Lokalita`, `Technika`, `Urychlovac` and their columns). User-facing texts are Czech.
- XML documentation on every public type and member - the build must stay at **zero warnings**.
- Constructors check their arguments with `ArgumentNullException.ThrowIfNull`.
- Pass the `CancellationToken` down to every async call. No `.Result` / `.Wait()`.
- Explicit `StringComparison` in memory; keep EF query expressions translatable to SQL.
- The JSON contract is camelCase and omits nulls; enum values are strings. Return `ActionResult<T>` with a
  DTO record (no anonymous objects), use enums for closed sets of values, and mark non-200 statuses with
  `[ProducesResponseType]` - the frontend types are generated from what the OpenAPI document says.
- Timestamps are UTC. Use `TimeProvider`, not `DateTime.UtcNow`, in new logic that tests need to control.
- Do not log or return personal data (birth numbers, names) beyond what the feature needs.

## Finish

```bash
dotnet build RT-CareFlow.sln      # 0 warnings, 0 errors
dotnet test RT-CareFlow.sln       # all green
dotnet format RT-CareFlow.sln     # then --verify-no-changes must pass
```

For anything that depends on SQL Server itself (DDL, indexes, raw SQL) also run the API against a real
database - see the `run-rt-careflow` skill.
