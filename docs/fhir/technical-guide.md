# RT-CareFlow FHIR integration guide

The integration exposes two APIs for different jobs.

| API | Local server | Use it for | Authentication |
| --- | --- | --- | --- |
| IRIS FHIR R4 | `http://127.0.0.1:52773/fhir/r4` | Find linked records, exchange resources, and make direct versioned data edits | HTTP Basic with local IRIS credentials |
| RT-CareFlow REST | `http://127.0.0.1:5055` | Check the planning queue, assign work, record completion, and apply application rules | Bearer JWT for workflow requests |

Import the [FHIR OpenAPI file](iris-fhir.openapi.json) or the [planning OpenAPI file](rt-careflow-planning.openapi.json) in Bruno with **Import Collection**. The files describe the interactions used here. IRIS publishes its [FHIR capability statement](http://127.0.0.1:52773/fhir/r4/metadata), and the app publishes its [complete internal OpenAPI document](http://127.0.0.1:5055/swagger/internal/swagger.json). The existing [FHIR Bruno collection](../../bruno-fhir/README.md) also includes request sequencing, variables, and live assertions. [Bruno OpenAPI import documentation](https://github.com/usebruno/bruno-docs/blob/main/v3/open-api/importOAS.mdx)

## Find related records through FHIR

Set `Accept: application/fhir+json` and use the FHIR server URL. The migrated dataset has `meta.tag.system` set to `urn:rt-careflow:dataset` and `meta.tag.code` set to `rtcareflow-local`.

| Goal | Request path and query parameters |
| --- | --- |
| Discover server capabilities | `GET /metadata` |
| Find a patient by source ID | `GET /Patient` with `identifier` set to `urn:rt-careflow:record-id\|rtcareflow-local:patient:<sourcePatientId>` |
| Find series for that patient | `GET /CarePlan` with `patient` set to `Patient/<fhirPatientId>` |
| Find courses related to a series | `GET /ServiceRequest` with `based-on` set to `CarePlan/<fhirSeriesId>` |
| Inspect one series | `GET /CarePlan/<fhirSeriesId>` |
| Count the imported appointments | `GET /Appointment` with `_summary=count` and `_tag` set to `urn:rt-careflow:dataset\|rtcareflow-local` |

Use `_tag` to scope searches to the app dataset. Enter the literal token separator `|` in Bruno's query editor or encode it as `%7C` in a URL. Follow `Bundle.link` entries whose `relation` is `next`. The local IRIS configuration can reject broad searches that match more than 1,000 records. Use an identifier or relationship filter, or use `_summary=count` for a count. FHIR versioning, searches, and transaction semantics are described in the standard. [HL7 FHIR R4 HTTP API](https://hl7.org/fhir/R4/http.html)

## Make direct FHIR edits

The **Disposable patient** folder creates, updates, and deletes a synthetic patient under its own dataset tag. For a direct correction to an app record, first read its current resource. Edit that JSON and send it back as `application/fhir+json` using `PUT /<resourceType>/<id>`. Send the returned ETag in `If-Match`, or construct it from `meta.versionId` as a weak ETag such as `W/"3"`. If the server reports a version conflict, reread the resource and review the change before retrying.

RT-CareFlow matches managed resources by dataset, type, and stable ID. Preserve their tag, identifiers, references, extensions, and fields unrelated to the edit. The app reads direct FHIR edits on its next clinical request. Use the app API for actions that need RT-CareFlow's roles, edit leases, or notifications. [Resource mapping and identifier conventions](../../README-FHIR.md#fhir-fields-and-bruno)

A FHIR transaction goes to `POST /` relative to the FHIR base URL with a `Bundle` whose `type` is `transaction`. Set `entry.request.method` and `entry.request.url` for each change, include `entry.resource` for writes, and use `entry.request.ifMatch` when updating an existing version. The server commits the entries together. Try deletion on the disposable records in the collection. [HL7 FHIR R4 transactions](https://hl7.org/fhir/R4/http.html#transaction)

## Check and record Plánování through RT-CareFlow

The **RT-CareFlow API** Bruno collection lives in [bruno](../../bruno). Set its `Local` environment's `baseUrl` to `http://127.0.0.1:5055`. In a Development instance, **Get Dev Users** and **Get Dev Token** can supply a local JWT. A `Fyzik` actor is required to change planning. Look up the intended active assignee through **Get Uzivatele**, using `role=Fyzik` and `aktivni=true`.

1. Find the exact series with `GET /api/v1/serie?search=C1&archivovano=false&pacientId=<patientId>`. C1 is a name shared by multiple series. Carry forward the numeric `serieID` from the selected result.
2. Use `kPlanovani=true` for the ready, unassigned queue. Read `GET /api/v1/serie/{id}` for the selected series. `workflow.planovatChybi=true` means drawing is complete and no planner is assigned. `workflow.step5Planovani.done=false` means planning is incomplete. A returned assignee with a missing completion timestamp means assigned and unfinished.
3. Send `PUT /api/v1/serie/{id}` with a bearer token. Set `planovaniUzivatelId` to the intended user's ID. Use `planovaniDatumCas: null` for assignment only. When recording work already performed, set the actual completion time as an ISO 8601 timestamp with a time-zone offset.
4. Build the full update from the fresh detail response. Keep the name, CT simulation date, start date, note, and fields for the download stage. Set `preserveZakresleni: true` to preserve drawing data. Use the edit-lease endpoints and `X-Patient-Edit-Token` when working under an active lease. Reread the series after the update.

The following builds the request body from the series detail. Set `completedAt` to `null` when assigning previously incomplete work.

```javascript
const body = {
  serieId: detail.serieID,
  name: detail.name,
  ctSimDatum: detail.ctSimDatum ?? null,
  zahajeniDatum: detail.zahajeniDatum ?? null,
  note: detail.note ?? null,
  stazeniUzivatelId: detail.workflow.step2Stazeni.uzivatel?.uzivatelID ?? null,
  stazenoDatumCas: detail.workflow.step2Stazeni.datumCas ?? null,
  preserveZakresleni: true,
  planovaniUzivatelId: assigneeId,
  planovaniDatumCas: completedAt,
}
```

A direct FHIR edit to a `CarePlan` is an administrative record edit under IRIS permissions. The application workflow above is the path for recording *Plánování* with the business rules in effect.
