# Backend coding guidelines

Rules for the C# code in `src/` and `tests/`. They are checked in review; most formatting rules are also
enforced by `.editorconfig` and `dotnet format`.

## Before you commit

```bash
dotnet build RT-CareFlow.sln      # 0 warnings
dotnet test RT-CareFlow.sln       # all green
dotnet format RT-CareFlow.sln     # applies .editorconfig
```

Update the README files (root and the project you changed) when you add a feature, change behaviour or
change dependencies.

## Solution structure

- The solution file is in the repository root. Projects with production code are under `src/`, test projects
  under `tests/`. Developer utilities, if any, go to `tools/`.
- One project per folder; the folder has the same name as the `.csproj`.
- The root has `README.md`, `.editorconfig`, `.gitignore` and `.gitattributes`. Longer documentation goes to
  `docs/` and is linked from the README. Each project has its own `README.md`.
- Common build settings live in `Directory.Build.props` (`src/` turns on XML documentation output, `tests/`
  brings the test packages).
- Use consistent casing in all paths and file names; the API runs on Linux.
- Dependencies point inwards only: `Domain` ← `Application` ← `Infrastructure` ← `Api`.

## Design

- Follow SOLID. Keep classes small and focused on one job.
- Use dependency injection. Depend on interfaces, not on concrete classes, across project boundaries.
- Read settings through the options pattern (`IOptions<T>`) from `appsettings.json` or environment variables.
  No hard-coded connection strings, paths or secrets.
- Write testable code: no hidden dependencies on the clock (`TimeProvider`), the file system or static state
  in business logic.
- Use .NET 8 and modern C#: records for data, pattern matching, collection expressions, file-scoped
  namespaces, nullable reference types.

## Resources and construction

- Dispose everything that implements `IDisposable` / `IAsyncDisposable`, preferably with `using` /
  `await using`.
- A constructor with parameters throws `ArgumentNullException` when a required argument is missing
  (`ArgumentNullException.ThrowIfNull(argument);`).
- Keep constructors trivial: no I/O, no long-running work, nothing that can throw apart from argument checks.

## Async

- Use `async` / `await` for all I/O. Never block on a task (`.Result`, `.Wait()`), never use `async void`.
- Accept a `CancellationToken` in async methods and pass it down to every call that takes one.
- Name async methods with the `Async` suffix.

## Strings

- Compare strings with an explicit `StringComparison` — `Ordinal` / `OrdinalIgnoreCase` for identifiers,
  codes and file names, `InvariantCulture` only when culture rules are really wanted.
  ```csharp
  if (fileName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase))
  ```
- Format and parse machine data with `CultureInfo.InvariantCulture`.
- Use `StringBuilder` only for heavy concatenation in loops.
- Expressions inside EF Core queries are translated to SQL; keep them translatable (no `StringComparison`
  overloads there).

## Types and style

- Use `var` only when the type is obvious from the right-hand side; write the type otherwise.
- Avoid `dynamic` and reflection.
- Formatting, brace style, `using` placement and modifier order come from `.editorconfig` — do not fight it.

## Naming

- Follow the Microsoft .NET naming guidelines: PascalCase for types, methods, properties and constants;
  camelCase for locals and parameters; `_camelCase` for private fields; `s_camelCase` for private static
  fields; interfaces start with `I`.
- **Names and comments are in English.**
  The one exception is the domain vocabulary that mirrors the database and the JSON contract given by the
  assignment — `Pacient`, `Serie`, `Kurz`, `Uzivatel`, `Lokalita`, `Technika`, `Urychlovac` and their
  columns. Do not translate those, and do not add new Czech identifiers.
- Texts shown to users are Czech, because the application is Czech.
- Put the unit into the name when a value has one: `IntervalSeconds`, `MaxUploadBytes`, `TimeoutMs`.

## Documentation and comments

- Every public type and member has an XML documentation comment (`///`). The build writes the documentation
  file, so a missing comment is a warning — keep the build at zero warnings.
- Say what the thing is for, not what its name already says. Use `<param>`, `<returns>` and `<exception>`.
  Add an `<example>` to the main public entry points.
  ```csharp
  /// <summary>Stages the creation and update of every record of the dataset.</summary>
  /// <param name="dataset">The legacy data.</param>
  /// <param name="cancellationToken">Token to cancel the operation.</param>
  /// <returns>A task that completes when all changes are staged.</returns>
  public async Task MigrateAsync(LegacyDataset dataset, CancellationToken cancellationToken = default)
  ```
- Inside methods, comment only what the code cannot say: the reason for a non-obvious decision.
  Code should read without comments.

## API contract

- The OpenAPI documents generated from the code are the single source of truth for the HTTP contract; the
  frontend types are generated from them. Read [api-contract.md](api-contract.md) before changing a
  controller or a DTO.
- Return `ActionResult<T>` with a DTO record, never an anonymous object. State non-200 statuses with
  `[ProducesResponseType]`.
- A closed set of values is an `enum` (serialised as a string), not a set of `string` constants.
- Nullable members of a response are left out of the JSON, never sent as `null`.
- After a contract change run `npm run api:generate` in `frontend/` and commit the regenerated files.

## Database

- The schema is created by the idempotent script `src/RT-CareFlow.Api/Scripts/schema.sql`, which runs at
  every start. Every statement must be safe to run again (`IF NOT EXISTS …`, `IF COL_LENGTH(…) IS NULL …`).
- Mirror every schema change in `migrations/migration_step4_to_target.sql` and in the EF Core mapping
  (`AppDbContext`).
- Timestamps are stored in UTC.

## Tests

- Framework: NUnit, with Moq for mocks and FluentAssertions for assertions.
- One test project per production project, in `tests/`.
- Arrange – Act – Assert, separated by blank lines. One behaviour per test.
- Name tests `Method_Scenario_ExpectedResult`, so the name reads like a specification.
- Test success paths, failure paths, edge cases and boundary values.
- Tests are deterministic: no real clock, no network, no machine-specific paths.
- Mocking:
  - mock interfaces, not concrete classes;
  - set up only what the test uses;
  - match arguments specifically, use `It.IsAny<T>()` only when the value does not matter;
  - verify calls with explicit `Times`;
  - use `ReturnsAsync` for async methods.
- Test data:
  - constants for common values, builders or factory methods for larger objects
    (see `tests/RT-CareFlow.Infrastructure.Tests/TestSupport`);
  - realistic, meaningful values;
  - keep building data apart from the test logic.
- Database-backed logic is tested against the real `AppDbContext` on the EF Core in-memory provider
  (`TestDatabase`). Behaviour that depends on SQL Server itself must be checked against a real database.
- When a class owns resources, test that they are released, also on the failure path.
