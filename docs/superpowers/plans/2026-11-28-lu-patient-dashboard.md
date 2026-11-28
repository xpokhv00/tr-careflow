# Part 6 LU Patient Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Accept incremental ARIA appointment batches and show daily treatment progress and scheduled machine use for LU1–LU5.

**Architecture:** The existing API-key webhook validates and upserts into SQL Server. A JWT-protected MediatR query returns one aggregate response per selected date. The existing React application renders the response using UI5 and React Query.

**Tech stack:** .NET 8, ASP.NET Core, Entity Framework Core, SQL Server, MediatR, React, TypeScript, UI5, React Query, Bruno.

**Spec:** [Part 6 LU patient dashboard design](../specs/2026-11-28-lu-patient-dashboard-design.md)

## Global constraints

- Keep the five fields `AppointmentDateTime`, `ActivityNameENU`, `DimPatientID`, `AppointmentStatus`, and `MachineId`.
- Accept the statuses `Completed`, `In Progress`, and `Open` for the new contract. Use the exact activity strings below.
- Use UTC for stored appointment timestamps and `Europe/Prague` for the selected date, day boundaries, and scheduled hours.
- Keep the selected date plus two calendar days on either side and always return LU1–LU5.
- Verify with synthetic appointments in a disposable database. Use the customer export only to compare field formats and codebook values.

## Review focus

| Scenario | Acceptance check |
| --- | --- |
| Simultaneous retries and equivalent timestamps with different offsets | Task 1 verifies that a single appointment is stored. |
| Invalid rows or conflicting statuses in a batch | Task 1 verifies that the batch leaves the database unchanged. |
| Existing rows without status and existing callers using the legacy contract | Task 1 checks both paths before rollout. Task 2 verifies that unknown statuses stay out of dashboard aggregates. |
| A patient has mixed statuses or appears on multiple machines | Task 2 verifies distinct counts and that any unfinished treatment keeps a patient in the remaining count. |
| Prague DST, empty days, and date navigation during a slow request | Tasks 2 and 3 verify local date boundaries, a complete five-day grid, and date-specific rendering. |

## Task 1. Validate and upsert the incremental batch

**Files**

- Modify `src/RT-CareFlow.Api/Controllers/PublicController.cs`, `src/RT-CareFlow.Api/Scripts/schema.sql`, `src/RT-CareFlow.Infrastructure/Persistence/AppDbContext.cs`, and `src/RT-CareFlow.Infrastructure/DependencyInjection.cs`.
- Add `src/RT-CareFlow.Application/DTOs/LuAppointmentDtos.cs`, `src/RT-CareFlow.Application/Common/LuActivityCatalog.cs`, `src/RT-CareFlow.Application/Common/LuAppointmentBatchValidator.cs`, and `src/RT-CareFlow.Application/Common/ILuAppointmentBatchWriter.cs`.
- Add `src/RT-CareFlow.Infrastructure/Persistence/LuAppointmentBatchWriter.cs`.
- Update `bruno/Public/Public Post LU Aktivity.bru` with a synthetic request. Add the ingestion integration cases under `tests/RT-CareFlow.Lu.Tests/LuIngestionTests.cs` and add that test project to `RT-CareFlow.sln`.

**Interfaces**

- `LuAppointmentPayload` carries the five contract fields. Parse `AppointmentDateTime` with an explicit offset and normalize it before creating a key. Use the existing positive integer patient identifier and explicitly map `TrueBeam_LU1` through `TrueBeam_LU5` to display labels `LU1` through `LU5`.
- `LuAppointmentKey(DateTime AppointmentUtc, string ActivityName, int DimPatientID, string MachineId)` identifies a normalized appointment. `LuAppointmentUpdate(LuAppointmentKey Key, string Status)` carries the mutable status. `ILuAppointmentBatchWriter.UpsertAsync(IReadOnlyList<LuAppointmentUpdate> updates, CancellationToken ct)` applies validated updates in one transaction.
- Valid requests return the existing `202` shape with `count` equal to the number of submitted rows. Invalid requests return `400` with row-indexed validation errors. Missing or invalid API keys return `401`.

| Activity group | Exact values |
| --- | --- |
| Treatment | `0_New Start CT`, `1_New Start`, `10_SBRT`, `10_STX`, `11_STX hlava`, `2_Daily Treatment`, `3_Boost Treatment`, `4_ZMENA KURZU`, `5_NESTANDARDNI FRAKCIONACE`, `8_ RT DETI`, `9_PREPLANOVANY PAC.`, `90_TBI` |
| New setup | `0_New Start CT`, `1_New Start` |
| Pediatric | `8_ RT DETI` |
| Stereotactic | `10_SBRT`, `10_STX`, `11_STX hlava` |
| Interrupted | `Patient On Break` |
| Accepted outside the KPI groups | `Service` |

- [ ] Inventory deployed webhook callers and review counts of legacy rows, null statuses, and duplicate keys in the target database before rollout. Keep the legacy request path compatible if a deployed caller needs it. Preserve historical rows and confirm any remediation of existing non-null duplicate keys before adding the unique index to that database. Document upstream handling of `Cancelled`, `Pt. CompltFinish`, and `Overeni`.
- [ ] Write HTTP and SQL integration checks against the running API and a disposable SQL Server database. Assert one stored row for two simultaneous identical requests. Replay `2026-11-10T07:00:00.123+01:00` as `2026-11-10T06:00:00.123Z` and assert it updates the same row from `Open` to `Completed`. Assert a neighboring request with timestamp ending in `.124Z` adds a separate row. Send a batch omitting the first row and assert its status remains `Completed`. Assert `400` and no writes for a valid row mixed with a null item, invalid status, unknown activity, invalid machine, missing offset, or conflicting statuses for a key. Assert `401` without an API key.
- [ ] Run `dotnet test tests/RT-CareFlow.Lu.Tests --filter FullyQualifiedName~LuIngestionTests` against the disposable environment and confirm the missing behaviors fail.
- [ ] Validate the entire list before writing and collapse identical duplicates. Update the EF mapping and bootstrap SQL to use `DATETIME2(7)` for the stored appointment timestamp. Apply the schema update idempotently for an existing database and enforce a composite unique index on accepted feed rows. A filtered index on non-null status keeps legacy null-status rows outside the new key where those rows exist. Serialize writes with a SQL Server transaction-owned application lock, fail on a negative lock result, and look up existing feed rows by the submitted UTC timestamps before matching the complete keys. Persist once per batch and commit before returning `202`.
- [ ] Re-run the ingestion tests. Apply the schema twice to a fresh database and to a disposable copy of the prior schema with synthetic legacy rows. Verify each run succeeds and preserves the legacy rows. Verify the updated Bruno request returns `202`.

## Task 2. Serve the authenticated dashboard read model

**Files**

- Add `src/RT-CareFlow.Api/Controllers/LuDashboardController.cs`, `src/RT-CareFlow.Application/DTOs/LuDashboardDto.cs`, `src/RT-CareFlow.Application/Queries/GetLuDashboardQuery.cs`, and `src/RT-CareFlow.Application/Handlers/GetLuDashboardHandler.cs`.
- Add `tests/RT-CareFlow.Lu.Tests/LuDashboardTests.cs` and `bruno/Statistics/Get LU Dashboard.bru`.

**Interfaces**

- `GET /api/v1/lu-dashboard?date=2026-11-10` uses JWT and requires an ISO calendar date. `GetLuDashboardQuery(DateOnly Date)` returns `LuDashboardDto`.
- The response has `date`, `dates` in chronological order, `kpis` with `treatmentPatients`, `newSetups`, `pediatricPatients`, `stereotacticPatients`, and `interruptedPatients`, and `machines` ordered LU1–LU5.
- Each machine has `machineId` using the LU display label, `completedPatients`, `remainingPatients`, and `days`. Each day has `date`, `patientCount`, and optional Prague-local `firstScheduledTime` and `lastScheduledTime` in `HH:mm` format. Empty cells carry a zero count with absent times. The response contains aggregate data only.

- [ ] Write aggregate tests using synthetic rows. On 10 November, give patient 101 completed daily treatment and open new start on LU1, patient 102 completed stereotactic treatment on LU1, patient 101 completed pediatric treatment on LU2, and patient 103 an open break on LU1. Assert KPI counts `2, 1, 1, 1, 1` in field order. Assert LU1 has one completed and one remaining patient and LU2 has one completed and zero remaining. Assert only eligible treatment rows set the scheduled range. Add a null-status legacy row and a service row and assert the same counts. Verify an empty machine-day, no patient identifiers in the response, `401` without a JWT, and `400` for an invalid date.
- [ ] Add DST cases covering 29 March and 25 October 2026. Assert that Prague-local dates govern assignment, including appointments on both sides of local midnight and two distinct UTC times that both display as `02:30` during the autumn clock change. Run `dotnet test tests/RT-CareFlow.Lu.Tests --filter FullyQualifiedName~LuDashboardTests` and verify the missing endpoint causes failure.
- [ ] Query only the UTC interval from Prague midnight two days before the selected date through the exclusive midnight three days after it. Project only the fields used by the calculations, reuse the catalog, and exclude rows with unsupported status or machine IDs. Group by Prague date, machine, and patient. Count a treatment patient as completed on a machine only when every eligible appointment in that group is complete. Calculate the scheduled range from UTC extrema converted to Prague local time.
- [ ] Re-run the dashboard tests and verify the Bruno request returns the same data shape.

## Task 3. Render the Part 6 React dashboard

**Files**

- Modify `frontend/src/App.tsx` and `frontend/src/api/types.ts`.
- Add `frontend/src/api/luDashboard.ts`, `frontend/src/pages/LuDashboardPage.tsx`, and `frontend/src/pages/LuDashboardPage.css`.

**Interface:** `useLuDashboard(date: string)` loads `/lu-dashboard` through the existing authenticated API client and keys its React Query request by the ISO date.

- [ ] Add the protected `/provoz-lu` route and **Provoz LU** navigation item. Default to the current Prague calendar date. Use the UI5 date picker and previous and next buttons. Keep calendar arithmetic independent of the browser's local timezone.
- [ ] Build the five Czech KPI cards, the horizontal UI5 `BarChart` with a shared stack ID for **Ozářeno pacientů** and **Zbývá pacientů**, and the five-day machine table. Show precise progress counts in accessible text and distinguish the selected date in the table. Label the scheduled range **Plánované časy ozařování**. Use the existing theme and stack the lower sections on narrow screens.
- [ ] Wire loading, empty, and error states to the selected date. Verify that a delayed response for the previous date cannot replace the selected date's content. Verify date-picker keyboard use, chart labels, and table alignment at desktop and narrow widths.
- [ ] Run `npm.cmd run build` from `frontend`. Launch the application against the synthetic fixture and verify the five cards, both chart measures, five dates, and empty machine rows for the selected date and an adjacent date.

## Task 4. Verify the batch-to-dashboard flow

- [ ] Build the solution with `dotnet build RT-CareFlow.sln` and run `dotnet test RT-CareFlow.sln` against the disposable SQL Server environment. Run `npm.cmd run build` from `frontend`.
- [ ] Post the Task 2 fixture through the webhook, then send only patient 101's LU1 new-start appointment with status `Completed`. Refresh the same dashboard date and verify LU1 moves from one completed and one remaining to two completed and zero remaining. Verify the five KPI counts and the schedule range retain their values. Repeat the update and verify the same result and stored row count.
- [ ] Review the diff against this plan. Keep the legacy contract and feed-value checks from Task 1 visible in the rollout handoff.
