# RT-CareFlow

A web application for a radiotherapy department. It tracks every patient's treatment series through the
contouring and planning steps, shows who is responsible for each step and which deadlines are at risk.

It replaces an old Microsoft Access application and **takes over its data**: the backend reads the Access
database (or its SQL export) directly. See [docs/legacy-migration.md](docs/legacy-migration.md).

Built for the hackathon challenge *RT-CareFlow* — background in [docs/assignment.md](docs/assignment.md).

## What it does

- Patients → series → courses, with the workflow stages (download, drawing, planning, treatment start)
  recorded by the signed-in user and checked against the user's role, deadlines (`OVS`), archiving and
  statistics.
- A patient record is locked while somebody edits it.
- Dashboard of the treatment machines LU1–LU5 fed by the external system.
- Codebooks: users (doctors, physicists), locations, techniques, accelerators.
- Import of patients from external systems (API and CSV folder) with operator confirmation.
- Migration of the old system's data, repeatable and with a report of problems in the old data.
- Notification of assignments (outbox + e-mail) and a public API for external systems.

## Repository layout

```
RT-CareFlow.sln
src/
  RT-CareFlow.Domain/          entities and interfaces
  RT-CareFlow.Application/     use cases (MediatR handlers, validators, DTOs, legacy migration rules)
  RT-CareFlow.Infrastructure/  EF Core, background services, file and e-mail adapters
  RT-CareFlow.Api/             ASP.NET Core API, SQL scripts, shipped legacy export
tests/                         NUnit test projects, one per production project
frontend/                      React + TypeScript + SAP UI5 Web Components (Vite)
bruno/                         Bruno collection with a request for every endpoint
migrations/                    SQL script that upgrades a step-4 database of the assignment in place
openapi/                       OpenAPI documents of the API — the source of the frontend types
docs/                          documentation
.claude/skills/                skills for Claude Code (how to run, change and check this project)
```

Each project has its own README:
[Domain](src/RT-CareFlow.Domain/README.md) ·
[Application](src/RT-CareFlow.Application/README.md) ·
[Infrastructure](src/RT-CareFlow.Infrastructure/README.md) ·
[Api](src/RT-CareFlow.Api/README.md) ·
[frontend](frontend/README.md)

## Run it

Requirements: .NET 8 SDK, Node.js 24+, Docker.

### Everything in Docker

```bash
docker compose up --build
```

- frontend: <http://localhost:3000>
- API: <http://localhost:8080>
- SQL Server: `localhost:1433`

The compose file runs the API in `Production`, where the development login is switched off. For local work
use the setup below.

### Local development

```bash
# 1. database
docker compose up -d mssql

# 2. API on http://localhost:5000
ASPNETCORE_ENVIRONMENT=Development \
ASPNETCORE_URLS=http://localhost:5000 \
ConnectionStrings__DefaultConnection='Server=localhost,1433;Database=RTCareFlow;User Id=sa;Password=RTCareFlow_Pass1!;TrustServerCertificate=True;' \
dotnet run --project src/RT-CareFlow.Api --no-launch-profile

# 3. frontend on http://localhost:5173 (proxies /api and /public to the API)
cd frontend && npm install && npm run dev
```

On the first start the API creates the database, applies the schema, imports the old system's data
shipped in `src/RT-CareFlow.Api/LegacyData/` and then seeds the demo users and the ARIA machine ids. Log in by choosing a user on the login page (development
only). Swagger is at <http://localhost:5000/swagger>.

The SQL Server 2022 image is x64 only. On Apple Silicon without x64 emulation use
`mcr.microsoft.com/azure-sql-edge` instead — the exact command is in
[.claude/skills/run-rt-careflow/SKILL.md](.claude/skills/run-rt-careflow/SKILL.md).

## Build and test

```bash
# backend
dotnet build RT-CareFlow.sln
dotnet test RT-CareFlow.sln
dotnet format RT-CareFlow.sln

# frontend
cd frontend
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build
npm run api:check        # the OpenAPI files and the generated frontend types are up to date
```

There is no continuous integration yet; run these commands before every commit.

## Configuration

Settings are in `src/RT-CareFlow.Api/appsettings.json` and can be overridden with environment variables
(`Section__Key`).

| Section | Purpose |
| --- | --- |
| `ConnectionStrings:DefaultConnection` | SQL Server connection |
| `Jwt` | issuer, audience and signing key of the access tokens — **change the key outside development** |
| `Smtp` | mail server for notifications |
| `Import:Csv` | shared folder for CSV batches from external systems |
| `LegacyMigration` | time zone of the old data and the import at startup |

## Documentation

- [docs/assignment.md](docs/assignment.md) — the challenge, the data model and a Czech–English glossary
- [docs/legacy-migration.md](docs/legacy-migration.md) — how the old data is taken over
- [docs/api-contract.md](docs/api-contract.md) — OpenAPI as the single source of truth for the API and the frontend types
- [docs/backend-coding-guidelines.md](docs/backend-coding-guidelines.md) — rules for C# code and tests
- [docs/frontend-coding-guidelines.md](docs/frontend-coding-guidelines.md) — rules for the React code and tests

## Contributing

- Work on a branch and open a pull request against `main`.
- Follow the coding guidelines above; keep the build at zero warnings and all tests green.
- Update the README files and `docs/` together with the code.
- Never commit real patient data, Access database files or secrets.
