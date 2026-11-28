---
name: frontend-feature
description: Add or change a screen, component, hook, API call or translation in the RT-CareFlow frontend (React, TypeScript, SAP UI5 Web Components, TanStack Query, react-i18next) the way this repository does it. Use for any change under frontend/, including new pages, tables, forms, dialogs, tests and API types, and for converting a feature from Carbon to UI5.
---

# Frontend changes in RT-CareFlow

Read `docs/frontend-coding-guidelines.md` first; it is the rulebook. This skill is the map and the checklist.
The **Import** feature is the reference implementation — when unsure, do what it does.

The UI library is SAP UI5 Web Components for React. `app/`, `shared/components`, `features/Auth` and
`features/Import` are converted; `Serie`, `Pacient`, `Codebooks`, `Statistics`, `LuDashboard` and
`LegacyMigration` still use Carbon and `shared/carbon` until they are converted. Never add Carbon to new
or converted code (ESLint forbids it in the folders listed in `UI5_FOLDERS` of `eslint.config.mjs`).

## Where things go

```
frontend/src/
  main.tsx, App.tsx, routes.ts, index.scss
  app/        providers, UI5 configuration (configureUi5.ts), routes, AppShell (shell bar + side navigation)
  api/        axios client, session store, one module per backend resource (types, query keys, hooks),
              schema.d.ts = types GENERATED from ../openapi/internal.json (never edit)
  features/   Auth/ Serie/ Pacient/ Codebooks/ Statistics/ LuDashboard/ Import/ LegacyMigration/
                components/  hooks/  utils/  test/mocks/
  i18n/       setup, typed hooks, locales/cs/<namespace>.json
  shared/     components/ (UI5), hooks/, utils/; carbon/ = Carbon versions for unconverted features
  test/       setup, render helpers with real providers, endpoint mocks (test/mocks),
              ui5/ = queries and interactions for UI5 components
```

## Files to imitate

| Need | Look at |
| --- | --- |
| File order (imports → constants → types → main → helpers → styles) | `features/Import/components/ImportBatches/ImportDavkaStavStatus.tsx` |
| Container (hooks, state, handlers) | `features/Import/components/PendingImports/PendingImportsContainer.tsx` |
| Dumb component (props in, UI5 out) | `features/Import/components/PendingImports/PendingImports.tsx` + `PendingImportsActions.tsx` |
| Table (typed columns, sorting, selection, row click) | `features/Import/components/PendingImports/PendingImportsTable.tsx`, `ImportHistory/ImportHistoryTable.tsx` (`shared/components/DataTable`) |
| Dialog, mounted only while open | `features/Import/components/ImportResultModal/ImportResultModal.tsx`, opened by `PendingImportsContainer.tsx` |
| Tabs | `features/Import/components/ImportTabs/ImportTabs.tsx` |
| Select filter (controlled, `event.detail`) | `features/Import/components/ImportHistory/ImportHistory.tsx` |
| Status, tag, message strip | `ImportStavStatus/ImportStavStatus.tsx`, `PendingImports/ImportPreviewTag.tsx`, `ImportBatches/ImportBatches.tsx` |
| Page with title and subtitle | `features/Import/ImportPage.tsx` (`shared/components/PageLayout`) |
| Form with a select and a submit button | `features/Auth/components/LoginPage/LoginForm.tsx` |
| Feature hook (returns data and callbacks, never JSX) | `features/Import/hooks/useImportAction.ts` |
| Pure logic with tests | `features/Import/utils/importDavky.ts`, `importPreview.ts` |
| Page with list + detail pane | `features/Serie/SeriePage.tsx` + `SerieDetailPane.tsx` (`shared/components/MasterDetailLayout`; the content is still Carbon) |
| API module (keys, type aliases, hooks, invalidation) | `api/import.ts`; optimistic update: `api/kurz.ts` |
| Translations | `i18n/locales/cs/import.json` through `useImportTranslation` (`i18n/hooks.ts`) |
| Czech label for a backend enum value | `features/Import/utils/localizeImport.ts`, `shared/utils/localizeUzivatel.ts` |
| Layout CSS with UI5 theme variables | `app/AppShell/AppShell.module.css`, `features/Import/components/ImportResultModal/ImportResultModal.module.css` |
| Shell: shell bar, navigation, responsive menu | `app/AppShell/` |
| Dumb component test | `features/Import/components/PendingImports/PendingImportsTable.test.tsx` |
| Container test (endpoint mocks, dialog, navigation) | `features/Import/components/PendingImports/PendingImportsContainer.test.tsx` |
| API hook test | `api/import.test.ts` |
| Mock data and endpoint mocks | `test/mocks/import.ts`, `features/Import/test/mocks/` |

Reuse what is in `shared/components` before writing something new (PageLayout, MasterDetailLayout,
DataTable, TablePagination, DateField, DateRangeField, CodebookSelect, DefinitionList, ErrorNotification,
StatusIndicator, LoadingIndicator).

## A typical change, step by step

1. **API** - if the backend contract changed, run `npm run api:generate` (exports the OpenAPI files and
   regenerates `src/api/schema.d.ts`). Give the types you need a name in `src/api/<resource>.ts`
   (`export type X = Schemas['XDto']`, query parameters with `QueryOf<'Controller_Action'>`) and add the hook
   with its query key and invalidation. Never write a DTO shape by hand.
2. **Logic** - pure functions in `features/<Feature>/utils`, with tests.
3. **Container + dumb components** - the container calls hooks and owns state; dumb components get props and
   render UI5 components, each imported from its own entry point (`@ui5/webcomponents-react/Button`), icons
   by name (`@ui5/webcomponents-icons/dist/refresh.js`). Events carry their data in `event.detail`; fields
   are controlled. Split anything that grows.
4. **Texts** - every user-facing string (also `aria-label`s) goes to `i18n/locales/cs/<namespace>.json` with
   a flat PascalCase key; plurals with `_one/_few/_many/_other`; never build a key at run time; backend enum
   values get a mapping function with an exhaustive `switch`.
5. **Route / navigation** - path in `routes.ts` → `<Route>` in `app/AppRoutes.tsx` → item in
   `app/AppShell/AppSideNav.tsx` → `Nav…` label in `i18n/locales/cs/common.json`.
6. **Tests** - next to the code. Render with `renderWithProviders` (real router, query client and i18n),
   assert on the real Czech strings with exact matches and `toBeVisible()`, mock only HTTP with the endpoint
   mocks. Every mock answers one request unless `maxUsageCount` says otherwise; a request without a mock
   fails the test. For UI5 screens take `screen`/`within` from `test/ui5/screen` (they see into shadow
   roots), await the first query after rendering (`await screen.findBy…`), drive with `userEvent` and the
   helpers of `test/ui5/interactions` (`selectOption`, `clearInput`, `getTableRows`, `getCellTexts`,
   `toggleRowSelection`, `sortTable`).

## Rules that are easy to miss

- UI5 first: no custom presentational component where UI5 has one, no inline `style`, no hard-coded
  colours or pixels - component props, `FlexBox` with `SPACE` gaps, or a small co-located `*.module.css`
  with the theme variables (`--sap…`). No `*.scss`, no `@carbon/*`, no `shared/carbon` in converted folders.
- Never import the root of `@ui5/webcomponents-react`; it loads every component.
- The built-in texts of UI5 are Czech already - do not translate them, and do not hide content with a CSS
  class if a test has to see that it is hidden.
- `columns` of a `DataTable` are memoized (with a comment) and `getRowId` lives outside the component.
- Named exports only, and export nothing that no other file uses - `npm run lint` runs knip and fails on
  unused exports, files and dependencies.
- No comments unless the logic is genuinely complicated.
- `package.json` versions are exact (`.npmrc` has `save-exact=true`); no `^` or `~`.
- API facts: JSON is camelCase, nullable fields are simply absent (optional, never `null`), timestamps are
  UTC without a zone marker (`formatServerDateTime`), validation errors are HTTP 400 parsed by
  `api/apiError.ts`.
- Components never import `axios`; they use hooks from `src/api`.
- Show every state of a screen: loading (`LoadingIndicator`), empty, error (`ErrorNotification`), data.

## Converting a feature from Carbon

Follow "Convert a feature from Carbon to UI5" in the guidelines: swap `@carbon/*` for UI5 components and
`shared/carbon/<Unit>` for `shared/components/<Unit>`, turn `*.module.scss` into `*.module.css`, keep
hooks/utils/API and their tests untouched, convert component and container tests with `test/ui5`, add the
folder to `UI5_FOLDERS` in `eslint.config.mjs`. The design to reproduce is the original UI5 frontend on
the `main` branch (`git show origin/main:frontend/src/pages/<Page>.tsx`).

## Finish

```bash
cd frontend
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build
```

Then look at the result in the browser against the real API (skill `run-rt-careflow`): desktop and narrow
width, no console errors.
