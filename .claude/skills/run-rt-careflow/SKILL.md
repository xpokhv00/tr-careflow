---
name: run-rt-careflow
description: Start RT-CareFlow locally (SQL Server, API, frontend) and drive it - log in, call the API, see a change working in the real app. Use when asked to run, start, smoke-test or screenshot the app, or to confirm a change end to end rather than only with unit tests.
---

# Run RT-CareFlow locally

Three parts: a SQL Server database, the .NET API (`src/RT-CareFlow.Api`) and the Vite frontend (`frontend/`).

## 1. Database

Preferred (x64 machines, or Docker with x64 emulation):

```bash
docker compose up -d mssql          # SQL Server 2022 on localhost:1433
```

On Apple Silicon without emulation that image fails with `exec format error`. Use the ARM-native engine
instead (a separate port keeps it away from anything else):

```bash
docker run -d --name rtcf-mssql -e ACCEPT_EULA=1 -e 'MSSQL_SA_PASSWORD=RTCareFlow_Pass1!' \
  -p 127.0.0.1:11433:1433 mcr.microsoft.com/azure-sql-edge:latest
```

Wait until `docker logs <container>` shows `SQL Server is now ready for client connections`.

## 2. API

`appsettings.json` points at the Docker host name `mssql`, so pass the connection string when running on the host:

```bash
ASPNETCORE_ENVIRONMENT=Development \
ASPNETCORE_URLS=http://127.0.0.1:5000 \
ConnectionStrings__DefaultConnection='Server=127.0.0.1,1433;Database=RTCareFlow;User Id=sa;Password=RTCareFlow_Pass1!;TrustServerCertificate=True;' \
dotnet run --project src/RT-CareFlow.Api --no-launch-profile
```

(use port `11433` with the ARM container). Run it in the background and wait for
`curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:5000/api/v1/auth/dev-users` to return `200`.

What happens at start:

- the database is created and `Scripts/schema.sql` is applied (idempotent);
- on the very first start the legacy export in `LegacyData/` is imported (116 patients, 116 series,
  96 courses, 70 users, codebooks) - see `docs/legacy-migration.md`;
- `Scripts/seed.sql` is applied (idempotent): four demo users (`lekar1`, `lekar2`, `fyzik1`, `fyzik2`) and
  the ARIA machine ids of the accelerators LU1-LU5;
- background services start: the CSV import folder watcher (`import/vstup` under the API folder) and the
  e-mail outbox. Add `Import__Csv__Povoleno=false` to keep the watcher quiet.

`ASPNETCORE_ENVIRONMENT=Development` matters: the login endpoints `auth/dev-users` and `auth/dev-token`
exist only in Development, and Swagger is at `/swagger`.

## 3. Frontend

```bash
cd frontend && npm install && npm run dev      # http://localhost:5173, proxies /api and /public to :5000
```

Log in by picking a user on the login page.

## Driving the API directly

```bash
B=http://127.0.0.1:5000/api/v1
TOKEN=$(curl -s -X POST $B/auth/dev-token -H 'Content-Type: application/json' -d '{"uzivatelId":1}' \
  | python3 -c "import json,sys; print(json.load(sys.stdin)['token'])")
curl -s "$B/serie?pageSize=5" -H "Authorization: Bearer $TOKEN"
curl -s "$B/legacy-migration/runs" -H "Authorization: Bearer $TOKEN"
```

User 1 is the first imported physicist. The demo users come after the imported ones - find their ids by
`externalID` in `GET /auth/dev-users`. The workflow is role-checked: a physicist records download and
planning, a doctor records drawing; the wrong role gets 403. The Bruno collection in `bruno/` has a request
for every endpoint (environment `Local`; run `Auth/Get Dev Token` first).

Writes to a patient's data need the patient edit lock: take it with
`PUT $B/pacienti/{id}/edit-lock/{guid}?acquire=true` and send the same GUID in the header
`X-Patient-Edit-Token`. Without a lock a write still passes unless somebody else holds one (then 423).

The public API (`/public/v1/...`) needs the header `X-Api-Key`; keys are rows of the `ApiKlic` table
(SHA-256 of the key in `KeyHash`).

## Stopping

Stop the API and Vite processes you started. Remove a throw-away database container with
`docker rm -f <name>`; `docker compose down` stops the compose database and keeps its data
(`docker compose down -v` deletes the data - ask before doing that).

## Gotchas

- A full `docker compose up` runs the API in `Production`, where the dev login endpoints return 404.
- SQL scripts run through `sqlcmd` need `-I` (quoted identifiers) to modify tables that have the filtered
  `LegacyID` indexes.
- The API stores timestamps in UTC without a zone marker; the frontend converts them to local time.
