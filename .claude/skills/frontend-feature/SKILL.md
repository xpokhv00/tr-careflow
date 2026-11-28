---
name: frontend-feature
description: Add or change a screen, component, hook, API call or translation in the RT-CareFlow frontend (React, TypeScript, Carbon Design System, TanStack Query, react-i18next) the way this repository does it. Use for any change under frontend/, including new pages, tables, forms, modals, tests and API types.
---

# Frontend changes in RT-CareFlow

Read `docs/frontend-coding-guidelines.md` first; it is the rulebook. This skill is the map and the checklist.
The **Serie** feature is the reference implementation — when unsure, do what it does.

## Where things go

```
frontend/src/
  main.tsx, App.tsx, routes.ts, index.scss
  app/        providers, routes, AppShell (header + side navigation)
  api/        axios client, session store, one module per backend resource (types, query keys, hooks),
              schema.d.ts = types GENERATED from ../openapi/internal.json (never edit)
  features/   Auth/ Serie/ Pacient/ Codebooks/ Statistics/ Import/ LegacyMigration/
                components/  hooks/  utils/  test/mocks/
  i18n/       setup, typed hooks, locales/cs/<namespace>.json
  shared/     generic components and utils used by several features
  test/       setup, render helpers with real providers, endpoint mocks (test/mocks)
```

## Files to imitate

| Need | Look at |
| --- | --- |
| File order (imports → constants → types → main → helpers → styles) | `features/Serie/components/SerieList/SerieStatusCells.tsx` |
| Container (hooks, state, handlers) | `features/Serie/components/SerieList/SerieListContainer.tsx` |
| Dumb component (props in, Carbon out) | `features/Serie/components/SerieList/SerieTable.tsx` |
| Modal, mounted only while open | `features/Serie/components/SerieEditModal/SerieEditModalContainer.tsx` + `SerieEditModal.tsx` |
| Feature hook (returns data and callbacks, never JSX) | `features/Serie/hooks/useSerieStatusAction.ts` |
| Pure logic with tests | `features/Serie/utils/serieForm.ts` |
| Page with list + detail pane | `features/Serie/SeriePage.tsx` + `SerieDetailPane.tsx` |
| API module (keys, type aliases, hooks, invalidation) | `api/serie.ts`; optimistic update: `api/kurz.ts` |
| Translations | `i18n/locales/cs/serie.json` through `useSerieTranslation` (`i18n/hooks.ts`) |
| Czech label for a backend enum value | `shared/utils/localizeUzivatel.ts` |
| Czech texts of Carbon's built-in labels | `shared/utils/carbonTranslations.ts` |
| Layout CSS with Carbon tokens | `shared/components/MasterDetailLayout/MasterDetailLayout.module.scss` |
| Container test / dumb test / API hook test | `SerieListContainer.test.tsx` / `SerieTable.test.tsx` / `api/serie.test.ts` |
| Mock data and endpoint mocks | `test/mocks/serie.ts`, `features/Serie/test/mocks/` |

Reuse what is in `shared/components` before writing something new (DateField, DateRangeField,
CodebookSelect, DefinitionList, ErrorNotification, StatusIndicator, TablePagination, MasterDetailLayout,
PageLayout).

## A typical change, step by step

1. **API** - if the backend contract changed, run `npm run api:generate` (exports the OpenAPI files and
   regenerates `src/api/schema.d.ts`). Give the types you need a name in `src/api/<resource>.ts`
   (`export type X = Schemas['XDto']`, query parameters with `QueryOf<'Controller_Action'>`) and add the hook
   with its query key and invalidation. Never write a DTO shape by hand.
2. **Logic** - pure functions in `features/<Feature>/utils`, with tests.
3. **Container + dumb components** - the container calls hooks and owns state; dumb components get props and
   render Carbon. Split anything that grows.
4. **Texts** - every user-facing string (also `aria-label`s) goes to `i18n/locales/cs/<namespace>.json` with
   a flat PascalCase key; plurals with `_one/_few/_many/_other`; never build a key at run time; backend enum
   values get a mapping function with an exhaustive `switch`.
5. **Route / navigation** - path in `routes.ts` → `<Route>` in `app/AppRoutes.tsx` → item in
   `app/AppShell/AppSideNav.tsx` → `Nav…` label in `i18n/locales/cs/common.json`.
6. **Tests** - next to the code. Render with `renderWithProviders` (real router, query client and i18n),
   assert on the real Czech strings with exact matches and `toBeVisible()`, mock only HTTP with the endpoint
   mocks. Every mock answers one request unless `maxUsageCount` says otherwise; a request without a mock
   fails the test.

## Rules that are easy to miss

- Carbon first: no custom presentational component where Carbon has one, no inline `style`, no hard-coded
  colours or pixels - Carbon props, or a small co-located `*.module.scss` with Carbon tokens.
- Named exports only, and export nothing that no other file uses - `npm run lint` runs knip and fails on
  unused exports, files and dependencies.
- No comments unless the logic is genuinely complicated.
- `package.json` versions are exact (`.npmrc` has `save-exact=true`); no `^` or `~`.
- API facts: JSON is camelCase, nullable fields are simply absent (optional, never `null`), timestamps are
  UTC without a zone marker (`formatServerDateTime`), validation errors are HTTP 400 parsed by
  `api/apiError.ts`.
- Components never import `axios`; they use hooks from `src/api`.
- Show every state of a screen: loading (skeleton), empty, error (`ErrorNotification`), data.

## Finish

```bash
cd frontend
npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build
```

Then look at the result in the browser against the real API (skill `run-rt-careflow`): desktop and narrow
width, no console errors.
