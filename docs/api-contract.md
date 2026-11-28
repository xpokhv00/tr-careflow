# API contract (OpenAPI)

The HTTP contract between the backend and its clients has **one source of truth: the backend code**.
The backend describes itself as OpenAPI documents, the documents are committed, and the frontend types are
generated from them. Nobody writes a request or response type by hand.

```
C# controllers + DTOs + XML docs
        │  dotnet run … --export-openapi          (no database, no server)
        ▼
openapi/internal.json   /api/v1    – used by the frontend (JWT)
openapi/public.json     /public/v1 – for external systems (API key)
        │  openapi-typescript
        ▼
frontend/src/api/schema.d.ts       – generated, never edited
        │  aliases
        ▼
frontend/src/api/<resource>.ts     – stable type names + TanStack Query hooks
```

## Changing the contract

1. Change the backend (DTO, command, controller).
2. Regenerate:

   ```bash
   cd frontend && npm run api:generate
   ```

   This exports both OpenAPI files and rebuilds `frontend/src/api/schema.d.ts`.
   Only the export: `dotnet run --project src/RT-CareFlow.Api -- --export-openapi ../../openapi`
   (the folder is relative to the API project folder).
3. `npm run typecheck` shows every place in the frontend that the change breaks. Fix them.
4. Commit the backend change, the two OpenAPI files and `schema.d.ts` together.

`npm run api:check` regenerates and fails when the committed files differ — run it before a pull request.

## Rules that keep the documents accurate

- **Nulls are never sent.** The API leaves a member without a value out of the response. In a response model
  a nullable C# member is therefore *optional* (not nullable) and every other member is *required*.
  In a request model — a type named `…Command`, `…Request` or `…Payload` — nullable members stay nullable,
  because a client may send `null` to clear a value. Request members that are not constructor parameters
  (init-only options such as `UpdateSerieCommand.PreserveZahajeni`) are optional. (`OmittedNullsSchemaFilter`)
- **Return typed results.** Use `ActionResult<T>` with a DTO record; never return an anonymous object.
  State a status other than 200 with `[ProducesResponseType]` (201 for create, 204 for no content,
  202 for accepted) — and remember that one explicit attribute switches the automatic 200 off.
- **Closed sets of values are enums** (serialised as strings), not `string` constants, so that the clients
  get a union type and the compiler checks every `switch`.
- **Errors have one body**, `ApiErrorResponse`: `type` + `errors` for a failed validation, `error` for
  anything else. It is added to every operation as 400 / 404 (`ErrorResponsesOperationFilter`).
  Operations that change data can also answer **403** (the signed-in role may not change that workflow step)
  and **423** (the patient is being edited by somebody else, or the caller's lock expired; `holder` names
  who holds it).
- **Writes to a patient's data carry the edit lock.** A client takes the lock with
  `PUT /api/v1/pacienti/{id}/edit-lock/{token}?acquire=true`, renews it while editing, sends the token in the
  header `X-Patient-Edit-Token` with every write and releases it with `DELETE`. The header is documented on
  every operation that changes data.
- **Operation ids are `Controller_Action`** (for example `Serie_GetList`); the frontend refers to query
  parameters by them. Renaming a controller or an action is a contract change.
- **XML documentation is the API documentation.** Summaries of controllers, actions, DTOs and their members
  appear in the documents and in Swagger UI (`/swagger`, Development only).

## Where the code is

| Part | Location |
| --- | --- |
| OpenAPI setup and filters | `src/RT-CareFlow.Api/OpenApi/` |
| Export mode (`--export-openapi`) | `src/RT-CareFlow.Api/OpenApi/OpenApiExport.cs`, `Program.cs` |
| Error body and API-only DTOs | `src/RT-CareFlow.Api/Contracts/` |
| Committed documents | `openapi/` |
| Generated types | `frontend/src/api/schema.d.ts` |
| Type helpers (`Schemas`, `QueryOf`) | `frontend/src/api/types.ts` |
