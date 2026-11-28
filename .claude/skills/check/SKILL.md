---
name: check
description: Run every quality gate of RT-CareFlow (backend build, tests and format; frontend typecheck, lint, format, tests and build) and report what fails. Use before committing or opening a pull request, after a larger refactor, or when asked whether the project is green.
---

# Quality gates

Run from the repository root. Report each command with its real result; do not summarise a failure away.

## Backend

```bash
dotnet build RT-CareFlow.sln -nologo                      # must end with 0 Warning(s), 0 Error(s)
dotnet test RT-CareFlow.sln -nologo                       # all tests pass
dotnet format RT-CareFlow.sln --verify-no-changes         # exit code 0; otherwise run `dotnet format RT-CareFlow.sln`
```

## Frontend

```bash
cd frontend
npm run typecheck
npm run lint            # zero errors and zero warnings
npm run format:check    # otherwise `npm run format`
npm run test
npm run build
npm run api:check       # regenerates the OpenAPI files and the frontend types; fails when they changed
```

`api:check` needs the .NET SDK. When it fails, the regenerated files are the correct ones: review the diff,
fix what `npm run typecheck` then reports, and commit them with the backend change.

## Also check by reading the diff

- A changed DTO or endpoint comes with regenerated `openapi/*.json` and `frontend/src/api/schema.d.ts`
  (never edited by hand), and is reflected in the Bruno collection and in the docs.
- A schema change is in `Scripts/schema.sql` (idempotent), in `migrations/migration_step4_to_target.sql`
  and in `AppDbContext`.
- New public C# members have XML documentation; new user-facing frontend strings are in the locale files.
- `package.json` has exact versions only (no `^` or `~`).
- No secrets, no real patient data and no Access database files are staged.
- README files and `docs/` describe the new behaviour.

Only the checks relevant to the changed area need to run for a small change (backend-only change:
backend block; frontend-only change: frontend block).
