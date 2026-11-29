# FHIR in RT-CareFlow

RT-CareFlow can use InterSystems IRIS for Health as its clinical data store while keeping its existing application interface and workflow. The alternative runs locally without an MSSQL connection. SQLite stores application state and a rebuildable read model for the dashboard and existing queries.

## What FHIR gives us

External tools and integrations can read patient, planning, and scheduling data using standard FHIR R4 resources. They can follow links from a patient to a series and its courses, and make versioned data corrections. RT-CareFlow still owns application actions such as assigning planning work and recording its completion.

```mermaid
flowchart LR
    UI["RT-CareFlow UI"] --> API["RT-CareFlow REST API"]
    API --> IRIS["IRIS FHIR R4<br/>Clinical records"]
    API --> SQLITE["SQLite<br/>App state and read model"]
    BRUNO["Bruno or integration client"] --> IRIS
    MSSQL["MSSQL source snapshot"] --> MIG["Migration"]
    MIG --> IRIS
    MIG --> SQLITE
```

| RT-CareFlow data | FHIR resource | Records in the verified local import |
| --- | --- | ---: |
| Patients | `Patient` | 116 |
| Series | `CarePlan` | 124 |
| Courses | `ServiceRequest` | 111 |
| LU scheduling entries | `Appointment` | 1,462 |
| **Total** | | **1,813** |

The local migration used confirmed synthetic data. A second run created zero duplicates and preserved an edit made after the import. The FHIR branch is `feature/fhir-backend`.

## Five-minute demo

1. In the **bruno-fhir** collection, select **Local** and run **Explore**. Open the capability statement and show the appointment count.
2. Run **Linked records**. Start from an imported course, open its series and patient, and show the source identifier used to correlate records.
3. Run **Disposable patient**. Show the create and read, the version change after editing, and the final delete. This folder uses its own test identifiers.
4. In the RT-CareFlow API collection, show the C1 planning queue with `search=C1` and `kPlanovani=true`. Open a result and point out the assignee and completion timestamp. If you demonstrate an assignment, use a prepared synthetic series and an active physicist in the demo environment.
5. Close with the boundary between the APIs. FHIR is the record interface. RT-CareFlow is the workflow interface and applies application roles, edit leases, and notification rules.

The local checks passed all 17 Bruno requests and verified changes in both directions between FHIR and RT-CareFlow. The local launcher disables outbound notification delivery while preserving its queue.

## Demo links

- [RT-CareFlow UI](http://127.0.0.1:5174/)
- [RT-CareFlow Swagger](http://127.0.0.1:5055/swagger/index.html)
- [Technical guide and OpenAPI files](technical-guide.md)
- [FHIR Bruno collection guide](../../bruno-fhir/README.md)
