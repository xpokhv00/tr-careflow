# Part 6 LU patient dashboard

## Scope

Add an incremental ARIA appointment feed and an authenticated React dashboard for LU1–LU5. The dashboard follows the customer mockup and uses the activity groups in `ActivityNameENU - popis.docx`. The machine table shows scheduled appointment times using the agreed five-field feed.

## Ingestion

Reuse the API-key-protected `POST /public/v1/lu-aktivity` and the existing SQL Server `LuAktivita` table. The request is a JSON array with these fields per item.

| Field | Proposed validation |
| --- | --- |
| `AppointmentDateTime` | ISO 8601 date and time with an explicit offset. Normalize to UTC and preserve the accepted timestamp precision in the match key. |
| `ActivityNameENU` | Exact string from the Part 6 codebook. |
| `DimPatientID` | Positive external patient identifier using the existing integer type, subject to confirmation against the live feed. |
| `AppointmentStatus` | One of `Completed`, `In Progress`, or `Open`. |
| `MachineId` | The machine's external ID from ARIA, up to 50 characters. The standard codebook entries map `TrueBeam_LU1` through `TrueBeam_LU5` to LU1–LU5. |

Look up the external ID in the machine codebook. For a new external ID, store the appointments and create one inactive codebook entry with an empty name. The dashboard uses the codebook name to group appointments. Appointments for a new machine become visible once the entry has a name.

Use the normalized timestamp, activity, external patient ID, and machine ID as the appointment key. Insert new keys and update the status of existing keys. Repeating a batch with the same statuses produces the same stored appointments. Omitted keys retain their stored status. The sender currently keeps appointment times and machine assignments fixed after first delivery.

A full date-range replacement would discard appointments absent from partial batches. A stable upstream appointment ID would support rescheduling and reassignment if ARIA adds those capabilities. The composite key fits the current incremental feed.

Validate the whole batch before writing. Apply the batch in a transaction with database-backed uniqueness for the appointment key. Reject conflicting statuses for the same key within a single request. The most recently applied valid batch supplies the status because the feed includes no source revision or update timestamp. An older status replay would therefore require an ordering guarantee from ARIA if out-of-order delivery is possible.

Before enforcing the contract, verify whether deployed callers use the older `ActivityName` request and review existing rows with missing status, duplicate keys, or invalid legacy values. Preserve existing caller behavior through a compatible transition if needed. The sample has `Cancelled`, `Pt. CompltFinish`, and `Overeni` outside the agreed values. Confirm upstream filtering or mapping before replaying the sample or onboarding the feed.

## Dashboard calculations

- Use Prague-local calendar days and query the selected day plus two calendar days on either side.
- Count distinct external patient IDs per selected-day KPI. Use the document's treatment group for the overall total, its new-start group for new setups, its pediatric and stereotactic groups for those cards, and `Patient On Break` for the interrupted-patient card. Groups can overlap.
- For each machine on the selected day, count each patient with a treatment appointment once. A patient is treated when all of their treatment appointments on that machine and day are completed. Any open or in-progress treatment appointment places the patient in the remaining count.
- For each machine-day cell, show the distinct treatment-patient count and the earliest and latest scheduled treatment appointment times. This is a proposed treatment-only range. A machine-day with no eligible appointments shows zero and a blank range.

## React dashboard

Add a protected **Provoz LU** page in the existing React application. Use the existing UI5 and React Query stack. The page opens on the current Prague date and provides previous day, date picker, and next day controls. Place the five KPI cards above a horizontal stacked progress chart and five-day machine table. Keep the chart and table side by side on desktop and stack them on narrower screens. Label the time range as scheduled in Czech and keep patient IDs out of the aggregate API response.

## Development and acceptance sequence

1. Update the ingestion contract, persistence, and Bruno request. Verify validation, atomic batches, duplicate delivery, status updates, and concurrent writes against SQL Server.
2. Implement the authenticated aggregate query and verify the five KPI mappings, repeated patients, mixed-status appointments, days with no activity, and Prague daylight-saving boundaries.
3. Add the React navigation, date controls, cards, chart, and machine table. Verify that all sections update together when the date changes, and check loading, empty, and error states at desktop and narrow widths.
4. Run the .NET and frontend builds. Verify the feed through the dashboard end to end using synthetic appointments and check the displayed counts and ranges against the expected values.
