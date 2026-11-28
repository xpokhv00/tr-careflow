# The assignment

A summary of the hackathon challenge **RT-CareFlow** (27–29 November 2026). The original material is in
Czech and is not part of the repository; this page keeps what a developer needs to know.

## Goal

Build a modern tool for managing and tracking the contouring and planning workflow in a radiotherapy
department. It replaces a small Microsoft Access application and **must take over its data**.

A working prototype should show:

- login and permissions,
- patients and their current state,
- recording and changing the workflow steps,
- work with deadlines.

Wanted later: e-mail notifications, integration with the Varian ARIA / Eclipse API, automatic updates from
integrated systems. Preferred technology: Microsoft SQL Server, .NET, Entity Framework.

## Data model

```
Pacient  1 ── N  Serie  1 ── N  Kurz
```

- **Pacient** – a person. Identified by the birth number (`RodneCislo`, 10 digits).
- **Serie** – one treatment episode of a patient (for example `C1`). Records who downloaded the series
  (a physicist) and when, who contoured it (a doctor) and when, the treatment start date, the contouring
  date, who planned it (a physicist) and when, whether it is archived or deleted, and a note.
- **Kurz** – one realisation of the plan inside a series (for example `C1.1`, `C1.2`): location, technique,
  accelerator, planned and verified flags.
- Codebooks: **Uzivatel** (doctors and physicists, told apart by `Role`), **Lokalita** (anatomical
  location), **Technika** (technique, with planning days and "requires verification"), **Urychlovac**
  (treatment machine).

Glossary:

| Czech | English |
| --- | --- |
| pacient | patient |
| série | series |
| kurz | course |
| lékař / fyzik | doctor / physicist |
| urychlovač | accelerator (treatment machine, "LU1"–"LU5") |
| lokalita | anatomical location |
| technika | irradiation technique |
| staženo | downloaded |
| konturace | contouring |
| zakreslení | drawing of the contours |
| plánuje | plans (planning physicist) |
| zahájení | treatment start |
| číselník | codebook |
| rodné číslo | national birth number |
| OVS | last working day before the treatment start |

## The steps of the assignment

1. **Original application** – the Access database and screenshots. Rules taken from it:
   - `OVS` column = the nearest previous working day (Monday–Friday) before the treatment start;
   - highlight a series without a contouring date;
   - highlight a series that has a contouring date but no planning physicist;
   - series can be archived;
   - statistics of machines, locations, physicists and doctors.
2. **Migration to MSSQL** – the first database design (`Lekar` and `Fyzik` as separate tables) and SQL
   scripts with the exported data.
3. **User migration** – `Lekar` and `Fyzik` are merged into `Uzivatel` with a `Role`; the three references
   from `Serie` become `StazeniUzivatelID`, `KonturaceUzivatelID`, `PlanovaniUzivatelID`.
4. **New columns** – `ExternalID` on `Uzivatel`, `Lokalita`, `Technika`, `Urychlovac` (identifier in an
   external system) and `Serie.CtSimDatum` (CT simulation date).
5. **Patients from external systems** – patients with their series arrive as CSV files in a shared folder
   or through an API. Nothing is created without confirmation by an operator. Existing patients get only
   the new series; an existing series is never duplicated. Every batch is logged; failed files stay in
   place; repeating a batch must be safe.
   CSV: `PatientId;LastName;FirstName;CourseId;CtSimDate`.
6. **LU patients** – a dashboard of the operation of the treatment machines LU1–LU5 built from a list of
   activities (patients per day, operating hours, new starts, children, stereotactic, interrupted).
7. **Communication with an external system** – when a worker is assigned or changed for *staženo*,
   *lékař (konturace)* or *plánuje*, the external system is told: which action, which patient and
   treatment, which worker and role, when it happened and when the message was sent.

## How the repository covers the data take-over

See [legacy-migration.md](legacy-migration.md). In short: the backend reads the Access database or the SQL
export, maps it to the final schema (steps 2–4 in one go) and can do so repeatedly.
