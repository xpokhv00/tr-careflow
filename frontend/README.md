# RT-CareFlow frontend

Web client of RT-CareFlow, the workflow application of a radiotherapy department. It tracks patients
(Pacient) → series (Serie) → courses (Kurz) through five workflow steps (CT sim, stažení, konturace,
zakreslení, plánování) and talks to the ASP.NET Core REST API under `/api/v1`. The UI is Czech.

**Coding rules: [`docs/frontend-coding-guidelines.md`](../docs/frontend-coding-guidelines.md).** Read
them before changing code; `src/features/Import` is the reference implementation.

The UI is being converted from Carbon to SAP UI5 Web Components. The shell, the shared components,
`Auth` and `Import` are converted; the other features still use Carbon until their turn (chapter 4 of
the guidelines says how to convert one).

## Stack

| Concern       | Choice                                                                        |
| ------------- | ----------------------------------------------------------------------------- |
| UI            | React 18, SAP UI5 Web Components for React (`@ui5/webcomponents-react`)       |
| Charts        | `@ui5/webcomponents-react-charts`                                             |
| Being removed | Carbon (`@carbon/react`, `@carbon/charts-react`) and Sass, feature by feature |
| Language      | TypeScript, strict                                                            |
| Build         | Vite, plain CSS modules with the UI5 theme variables                          |
| Server state  | TanStack Query + axios                                                        |
| Routing       | React Router                                                                  |
| Texts         | react-i18next, Czech (`cs`), typed keys                                       |
| Dates         | date-fns behind `src/shared/utils/date.ts`                                    |
| Tests         | Vitest, Testing Library, jsdom, MSW                                           |
| Quality gates | ESLint 9 (flat config), Prettier, knip (unused exports, files, dependencies)  |

All versions in `package.json` are exact (`.npmrc`: `save-exact=true`). Node 24 or newer.

## Folder structure

```
frontend/
  index.html, vite.config.ts, tsconfig.json, eslint.config.mjs, knip.json
  Dockerfile, nginx.conf          production image: static build behind nginx
  public/                         static files served as they are
  src/
    main.tsx                      entry point
    App.tsx                       providers + routes
    routes.ts                     route paths and path builders
    index.scss                    global styles (Carbon until the conversion is finished)
    app/                          providers, UI5 configuration, route table, shell (shell bar, navigation)
    api/                          axios client, session store, hooks per backend resource
    i18n/                         i18next setup, namespace hooks, locales/cs/*.json
    features/
      Auth/                       session provider, login page, route guard
      Serie/                      list, detail pane, courses editor, workflow stepper
      Pacient/ Codebooks/ Statistics/ LuDashboard/ Import/ LegacyMigration/
    shared/
      components/                 generic components composed from UI5
      hooks/                      generic hooks
      utils/                      generic pure functions
      carbon/                     Carbon versions of the shared components, for unconverted features
    test/                         test setup, render helpers, API mock factories
      ui5/                        queries and interactions for UI5 components in tests
```

Inside a feature: `<Feature>Page.tsx` (route components), `components/<Unit>/` (containers and
presentational components), `hooks/`, `utils/`, `test/mocks/`.

## Routes

| Path                         | Page                                  |
| ---------------------------- | ------------------------------------- |
| `/login`                     | development login (pick a user)       |
| `/serie`, `/serie/:id`       | series list, with the detail pane     |
| `/pacienti`, `/pacienti/:id` | patients                              |
| `/statistika`                | statistics                            |
| `/provoz-lu`                 | dashboard of the machines LU1–LU5     |
| `/ciselniky`                 | codebooks                             |
| `/import`                    | import of patients from other systems |
| `/migrace`                   | migration of data from the old system |

Every route except `/login` needs a session; without one the user is sent to `/login` and back
afterwards.

## Running

```bash
npm install
npm run dev        # http://localhost:5173
```

The dev server proxies `/api` and `/public` to the API at `http://localhost:5000`, so start the API
first (see the repository README). In development the login page offers the users returned by
`GET /api/v1/auth/dev-users` and signs in through `POST /api/v1/auth/dev-token`.

Production build and local preview:

```bash
npm run build      # type check + build into dist/
npm run preview
```

The Docker image (`Dockerfile`) builds with `npm ci && npm run build` and serves `dist/` with nginx;
`nginx.conf` forwards `/api/` and `/public/` to the `api` service and falls back to `index.html` for
client-side routes.

## Scripts

| Script                  | What it does                                       |
| ----------------------- | -------------------------------------------------- |
| `npm run dev`           | Vite dev server with the API proxy                 |
| `npm run build`         | type check + production build                      |
| `npm run preview`       | serve the production build                         |
| `npm run typecheck`     | `tsc --noEmit`                                     |
| `npm run lint`          | ESLint (zero warnings allowed) + unused-code check |
| `npm run lint:fix`      | ESLint with auto-fix                               |
| `npm run format`        | Prettier, write                                    |
| `npm run format:check`  | Prettier, check only                               |
| `npm run test`          | run all tests once                                 |
| `npm run test:watch`    | tests in watch mode                                |
| `npm run test:coverage` | tests with a coverage report in `coverage/`        |
| `npm run api:generate`  | export the backend OpenAPI files, regenerate types |
| `npm run api:types`     | regenerate `src/api/schema.d.ts` from `../openapi` |
| `npm run api:check`     | fail when the generated files are out of date      |

Before handing over a change:

```bash
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build
```

## Testing

Tests sit next to the code (`Thing.test.tsx`). They render with the real providers through
`renderWithProviders` / `renderHookWithProviders` from `src/test`, assert on the real Czech texts and
replace only HTTP: every request must be answered by an endpoint mock from `src/test/mocks`
(`mockGetSerieList({ result })`), and a request without a mock fails the test.

UI5 components keep their content in shadow roots and render one frame after React. Tests of UI5
screens therefore take `screen` and `within` from `src/test/ui5/screen` (same queries, shadow roots
included) and the helpers of `src/test/ui5/interactions` (`selectOption`, `clearInput`, `getTableRows`,
`toggleRowSelection`, `sortTable`…), and await the first query after rendering. The guidelines have
the details and the limits of jsdom.

```bash
npm run test -- src/features/Serie          # one folder
npm run test -- SerieTable                  # one file by name
```

## Working with the API

- The session (JWT + user) is kept by `src/api/session.ts`; components read it through `useAuth()`.
- `src/api/client.ts` adds the `Authorization` header and ends the session on `401`.
- Each backend resource has one module in `src/api` with its types, query keys and hooks. Components
  use the hooks; they never call axios.
- The request and response types are generated from the backend's OpenAPI document
  (`../openapi/internal.json` → `src/api/schema.d.ts`, never edited by hand) and aliased in the resource
  modules. After a backend contract change run `npm run api:generate` (needs the .NET SDK); see
  [../docs/api-contract.md](../docs/api-contract.md).
- Server timestamps are UTC without a zone marker — show them with `formatServerDateTime`.
