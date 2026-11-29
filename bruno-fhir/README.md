# RT-CareFlow FHIR R4 Bruno collection

Open this directory as a collection in Bruno and select the `Local` environment. It targets the local InterSystems IRIS R4 endpoint and uses the development credentials. Adjust the environment for your local endpoint and dataset.

Run the commands below from this directory. Use `npx.cmd` in Windows PowerShell.

```sh
npx --yes @usebruno/cli@4.4.0 run Explore --env Local --noproxy
npx --yes @usebruno/cli@4.4.0 run "Linked records" --env Local --noproxy
npx --yes @usebruno/cli@4.4.0 run "Disposable patient" --env Local --noproxy
```

- **Explore** checks the capability statement and searches the selected dataset by tag for Patient, CarePlan, and ServiceRequest. It also counts appointments using a FHIR summary query. Empty results are valid before importing data.
- **Linked records** requires an imported dataset containing a course. Run it in order to discover a ServiceRequest, read its CarePlan and Patient, and search for the Patient by its RT-CareFlow source identifier. Set `dataset` in Local or pass `--env-var dataset=...` to inspect a different imported dataset.
- **Disposable patient** generates a synthetic `bruno-` dataset and Patient ID, checks that the ID is unused, then creates, reads, updates with a version check, deletes, and verifies deletion. Run the folder in order. If you stop before deletion in Bruno Desktop, finish with **Delete disposable patient** in the same session.

To point a separately started app at the smoke-test data, select a new dataset matching `bruno-<13-digit timestamp>-<13 lowercase hex digits>` using `--env-var disposableDataset=...`, and configure the app with the same dataset. Run the desired request files together in sequence if you need to pause before the deletion. Keep the Patient ID `<disposableDataset>-patient-1` for cleanup.
