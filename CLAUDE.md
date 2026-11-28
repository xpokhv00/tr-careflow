# RT-CareFlow

Web application for a radiotherapy department: patients → series → courses tracked through the
contouring/planning workflow. Replaces an old Microsoft Access application and takes over its data.
Hackathon project; the assignment is summarised in `docs/assignment.md` (includes a Czech–English glossary).

## Layout

- `src/` — .NET 8 backend: `RT-CareFlow.Domain` ← `RT-CareFlow.Application` ← `RT-CareFlow.Infrastructure`
  ← `RT-CareFlow.Api` (MediatR, EF Core, SQL Server, FluentValidation). Solution: `RT-CareFlow.sln`.
- `tests/` — NUnit + Moq + FluentAssertions, one project per production project.
- `frontend/` — React 18 + TypeScript + Vite, SAP UI5 Web Components for React, TanStack Query, react-i18next
  (Czech UI). Being converted from Carbon feature by feature; the unconverted features still use it.
- `openapi/` — OpenAPI documents exported from the backend. `bruno/` — API request collection. `migrations/` — in-place upgrade script for an assignment step-4 database.
- `docs/` — guidelines and feature documentation.

## Rules (read the full documents before changing code)

- Backend: `docs/backend-coding-guidelines.md`
- Frontend: `docs/frontend-coding-guidelines.md`
- Legacy data migration: `docs/legacy-migration.md`
- API contract (OpenAPI → generated frontend types): `docs/api-contract.md`

The ones that matter most:

- Names and comments are English. The given domain words stay Czech and must not be translated:
  `Pacient`, `Serie`, `Kurz`, `Uzivatel`, `Lokalita`, `Technika`, `Urychlovac` and their columns/JSON fields.
  Texts shown to users are Czech.
- Backend: XML docs on every public member, build at zero warnings, constructor argument checks,
  cancellation tokens passed down, explicit `StringComparison`.
- Frontend: UI5 components instead of custom ones (never Carbon in new or converted code), dumb components +
  container hooks, every file ordered imports → constants → types → main code → helpers → styles, named
  exports only, nothing exported that no other file uses, all user-facing strings through i18n, layout CSS
  only in plain CSS modules with the UI5 theme variables, tests of UI5 screens through `src/test/ui5`,
  exact versions in `package.json`.
- Comment only what the code cannot say.
- The database schema is the idempotent script `src/RT-CareFlow.Api/Scripts/schema.sql` (no EF migrations);
  mirror changes in `migrations/migration_step4_to_target.sql` and `AppDbContext`.
- The backend's OpenAPI documents (`openapi/*.json`) are the single source of truth for the API.
  `frontend/src/api/schema.d.ts` is generated from them — never edit it or hand-write a DTO type;
  after a contract change run `cd frontend && npm run api:generate` and commit the result.
  JSON is camelCase and never contains nulls.
- The legacy files and the database contain patient names and birth numbers — keep them out of logs,
  commit messages and external services.

## Commands

```bash
dotnet build RT-CareFlow.sln && dotnet test RT-CareFlow.sln && dotnet format RT-CareFlow.sln --verify-no-changes
cd frontend && npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build
cd frontend && npm run api:check    # OpenAPI files and generated types are up to date
```

## Skills in `.claude/skills/`

- `run-rt-careflow` — start the database, API and frontend and drive the app.
- `backend-feature` — how a backend change is built here, step by step.
- `frontend-feature` — how a frontend change is built here, step by step.
- `legacy-migration` — operate, debug or extend the migration from the old Access application.
- `check` — run every quality gate before committing.
