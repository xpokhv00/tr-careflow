# Frontend coding guidelines

These are the coding practices of the RT-CareFlow frontend (`frontend/`). Every contributor — human or
AI agent — follows them, and reviewers make sure no new violation enters the codebase. Fix existing
violations whenever you touch the surrounding code.

Most rules are checked automatically by `npm run lint` (ESLint + unused-code check), `npm run typecheck`
and `npm run format:check`. A rule that no tool can check is still a rule.

To propose a new practice or change one, open a dedicated change that touches only this document.
Do not mix a guideline change with a code change.

**Reference implementation:** `frontend/src/features/Serie`. When in doubt, do what Serie does.

- [1. Architecture](#1-architecture)
- [2. TypeScript](#2-typescript)
- [3. React](#3-react)
- [4. Carbon and styling](#4-carbon-and-styling)
- [5. API layer](#5-api-layer)
- [6. Internationalization (i18n)](#6-internationalization-i18n)
- [7. Unit tests](#7-unit-tests)
- [8. Tooling and dependencies](#8-tooling-and-dependencies)
- [9. Recipes](#9-recipes)

---

## 1. Architecture

### Stack

React 18, TypeScript (strict), Vite, Carbon Design System (`@carbon/react`, `@carbon/icons-react`,
`@carbon/charts-react`), TanStack Query, axios, React Router, react-i18next, date-fns, Vitest + Testing
Library + MSW.

### Folder structure

```
frontend/src/
  main.tsx              entry point (loads global styles, renders <App />)
  App.tsx               providers + routes
  routes.ts             route paths and path builders
  index.scss            global Carbon styles (the only global stylesheet)
  app/                  application shell: providers, route table, header, side navigation
  api/                  axios client, session store, one module per backend resource
  i18n/                 i18next setup, namespace hooks, locales/cs/<namespace>.json
  features/
    <Feature>/          Auth, Serie, Pacient, Codebooks, Statistics, Import, LegacyMigration
      <Feature>Page.tsx       route component(s)
      components/<Unit>/      containers and presentational components of one UI unit
      hooks/                  feature hooks that combine API hooks with UI state
      utils/                  pure functions (mapping, validation, derived values)
      test/mocks/             feature-level mock data and mock sets
  shared/
    components/<Unit>/  generic presentational components built from Carbon
    utils/              generic pure functions (dates, search, Carbon label translations)
  test/                 test setup, real-provider render helpers, API mock factories
```

### Layers

Imports go in one direction only:

```
shared, i18n  ←  api  ←  features  ←  app
```

- `shared` knows nothing about the API, features or routing of a feature.
- `api` knows nothing about React components.
- A feature may import another feature only to reuse its domain UI (for example the Pacient pages reuse
  the Serie status action). Generic things move to `shared` instead.
- `app` wires features together and contains no business logic.

### Where does a new file go?

| What                                              | Where                                               |
| ------------------------------------------------- | --------------------------------------------------- |
| Endpoint call, request/response type, query key   | `src/api/<resource>.ts`                             |
| Component used by one feature                     | `src/features/<Feature>/components/<Unit>/`         |
| Component usable by any feature                   | `src/shared/components/<Unit>/`                     |
| Pure helper of one feature                        | `src/features/<Feature>/utils/`                     |
| Date formatting, generic helper                   | `src/shared/utils/`                                 |
| User-facing text                                  | `src/i18n/locales/cs/<namespace>.json`              |
| Test of `Thing.tsx`                               | next to it, `Thing.test.tsx`                        |
| Mock data / mock endpoint of the API              | `src/test/mocks/<resource>.ts`                      |
| Mock data specific to one feature                 | `src/features/<Feature>/test/mocks/`                |

---

## 2. TypeScript

### Keep the same order in every file

Every `.ts`/`.tsx` file is ordered: **imports → important constants → types → main function(s) or
component → helpers → style constants.** The reader finds the important thing in the same place in
every file, and helpers never hide the main export. Test files follow the same order: constants and
types, then the single `describe`, then render helpers and helper components.

:x: Don't:

```tsx
import { Tag } from '@carbon/react';

function getWorkflowTagType(workflow: Workflow): 'green' | 'red' | 'gray' {
  // helper before the component it serves
}

type WorkflowTagProps = { workflow: Workflow };

export const WorkflowTag: React.FC<WorkflowTagProps> = ({ workflow }) => {
  // ...
};
```

:white_check_mark: Do (`features/Serie/components/SerieList/SerieStatusCells.tsx`):

```tsx
import { Tag } from '@carbon/react';

type WorkflowTagProps = { workflow: Workflow };

export const WorkflowTag: React.FC<WorkflowTagProps> = ({ workflow }) => {
  // ...
};

function getWorkflowTagType(workflow: Workflow): 'green' | 'red' | 'gray' {
  // ...
}
```

Helpers are `function` declarations so they can be used above the place where they are written.

### Do not export what no other file uses

An export is a promise that someone else depends on it. Keep everything private until a second file
needs it. `npm run lint` fails on unused exports, unused files and unused dependencies.

:x: Don't:

```ts
export const PICKER_PAGE_SIZE = 500; // used only inside pacient.ts
export type OptimisticUpdate = { previousKurzy: Array<Kurz> | undefined };
```

:white_check_mark: Do:

```ts
const PICKER_PAGE_SIZE = 500;
type OptimisticUpdate = { previousKurzy: Array<Kurz> | undefined };
```

### Use named exports, exported where they are defined

No `default` exports (tool config files such as `vite.config.ts` are the only exception) and no
separate `export { … }` blocks.

:x: Don't:

```ts
const SeriePage: React.FC = () => {
  /* ... */
};

export default SeriePage;
export { getSerieDetailPath };
```

:white_check_mark: Do:

```ts
export const SeriePage: React.FC = () => {
  /* ... */
};

export function getSerieDetailPath(serieId: number): string {
  /* ... */
}
```

### Describe data with `type` aliases and unions

Use `type`, not `interface`. Model backend statuses as unions of string literals, named in the
singular — a type describes one value, even if many values exist.

:x: Don't:

```ts
interface ImportZaznam {
  stav: string;
}
type ImportStavy = 'Prijato' | 'Zpracovano';
```

:white_check_mark: Do:

```ts
type ImportStav = 'Prijato' | 'Zpracovano' | 'Duplicita' | 'Zamitnuto' | 'Chyba';

type ImportZaznam = {
  stav: ImportStav;
};
```

### Take API types from the API layer

The backend's OpenAPI document is the single source of truth for the HTTP contract.
`src/api/schema.d.ts` is **generated** from it (`npm run api:generate`) and is never edited by hand.
`src/api/<resource>.ts` gives the generated types stable names next to the hook that uses them; components
import them from there and never redeclare the shape of a request or a response. A component that needs
only part of an object says so with `Pick`.

```ts
// src/api/serie.ts
export type SerieListItem = Schemas['SerieListItemDto'];
export type SerieListParams = QueryOf<'Serie_GetList'>;
export type UpdateSerieRequest = Omit<Schemas['UpdateSerieCommand'], 'serieId'>;
```

When the backend contract changes, regenerate (`npm run api:generate`) and let the compiler show what the
change breaks. `npm run api:check` fails when the committed files are out of date.

:x: Don't:

```tsx
type Row = { serieID: number; name: string; ovs?: string }; // a private copy of SerieListItem
```

:white_check_mark: Do:

```ts
import type { SerieListItem } from '../../../api/serie';

export function getOvsUrgency(
  { ovs, workflow }: Pick<SerieListItem, 'ovs' | 'workflow'>,
  today: Date
): OvsUrgency {
  /* ... */
}
```

### Use `Array<Item>` instead of `Item[]`

Code is read more often than it is written. That a value is an array matters most, so `Array` comes
first.

:x: Don't: `const kurzy: Kurz[] = [];`

:white_check_mark: Do: `const kurzy: Array<Kurz> = [];`

### Use type annotations instead of type assertions with object literals

An annotation is visible up front and reports every deviation of the literal from the type. An
assertion silences the compiler.

:x: Don't:

```ts
const paging = { page: 1, pageSize: 20 } as SeriePaging;
```

:white_check_mark: Do:

```ts
const paging: SeriePaging = { page: 1, pageSize: 20 };
```

### Avoid `any`, give functions a return type

`any` switches type checking off for everything it touches; use a precise type, a generic or
`unknown` with a type guard (`src/api/apiError.ts`). Every function and hook declares its return type.
Components are typed as `React.FC<Props>`.

### Use proper camelCase/PascalCase

Only the first letter of each word is upper-case, also in abbreviations: `serieId`, `toIsoDate`,
`ApiError`, `mockGetSerieList` — not `serieID`, `toISODate`, `APIError`.

Field names that come from the backend keep the spelling of the backend (`serieID`, `pacientID`,
`rodneCislo`). Domain words stay Czech and are not translated in code: `Pacient`, `Serie`, `Kurz`,
`Uzivatel`, `Lokalita`, `Technika`, `Urychlovac`.

:x: Don't: `onChange={(lokalitaID) => onChange({ lokalitaID })}`

:white_check_mark: Do: `onChange={(lokalitaId) => onChange({ lokalitaID: lokalitaId })}`

### Name files and folders after what they export

- Components and their folders: PascalCase — `SerieTable.tsx`, `components/SerieList/`.
- Feature folders: PascalCase — `features/LegacyMigration/`.
- Everything else (hooks, utilities, mocks, styles of utilities): camelCase — `useSerieStatusAction.ts`,
  `serieFilters.ts`, `test/mocks/serieForm.ts`.
- A style file is named after its component: `SerieList.module.scss`.

### Use SCREAMING_SNAKE_CASE for global constants and `as const` for constant objects

A constant that is not scoped to one function is written in SCREAMING_SNAKE_CASE, so the reader knows
it is defined elsewhere. Constant objects get `as const`, so nobody can mutate them by accident. No
magic numbers or strings in the middle of the logic.

:x: Don't:

```ts
export const routes = { serie: '/serie' };
const result = await apiClient.get('/pacienti', { params: { pageSize: 500 } });
```

:white_check_mark: Do:

```ts
export const ROUTE = { serie: '/serie' } as const;

const PICKER_PAGE_SIZE = 500;
```

### Distinguish optional parameters from mandatory parameters that may be undefined

`param?: T` may be left out; `param: T | undefined` must always be passed. When leaving the argument
out makes no sense, do not make it optional — a forgotten argument must be a compile error.

:x: Don't:

```ts
export function formatDate(isoDate?: string): string | undefined;

formatDate(); // compiles, and is always a mistake
```

:white_check_mark: Do:

```ts
export function formatDate(isoDate: string | undefined): string | undefined;
```

### Use optional chaining and nullish coalescing

Reach into nested data with `?.` and provide the fallback with `??`. No path-string helpers, no
`||` for values where `''`, `0` or `false` are valid.

```ts
const stazeno = workflow.step2Stazeni.uzivatel?.fullName ?? t('NoValue');
```

### Avoid nested ternary operators

A ternary that splits into three branches is harder to read than an early return.

:x: Don't:

```ts
return aktivni === undefined ? 'all' : aktivni ? 'active' : 'inactive';
```

:white_check_mark: Do:

```ts
if (aktivni === undefined) {
  return 'all';
}
return aktivni ? 'active' : 'inactive';
```

### Reduce nesting with early returns

Handle the special cases first and return; the main path stays at the lowest indentation.

### Prefer pure functions

A pure function is predictable and trivial to test. Pass in what the function needs — including the
current date — instead of reading it from the outside.

:x: Don't:

```ts
function isOverdue(ovs: string): boolean {
  return getDaysUntil(ovs, new Date()) < 0; // a different answer tomorrow
}
```

:white_check_mark: Do (`features/Serie/utils/getOvsUrgency.ts`):

```ts
export function getOvsUrgency(serie: Pick<SerieListItem, 'ovs' | 'workflow'>, today: Date): OvsUrgency;
```

### Use the date helpers of `shared/utils/date.ts`

Nothing imports `date-fns` directly (ESLint forbids it). If a helper is missing, add it to
`src/shared/utils/date.ts` with a test. Know the three kinds of dates of the API:

| Backend value                                | Example               | Display helper         |
| -------------------------------------------- | --------------------- | ---------------------- |
| Date (`ctSimDatum`, `ovs`, …)                | `2026-03-09`          | `formatDate`           |
| Time entered by a user (`stazenoDatumCas`, …) | `2026-03-09T14:05:00` | `formatLocalDateTime`  |
| Server timestamp, UTC without a zone marker  | `2026-03-09T13:05:00` | `formatServerDateTime` |

### Comment only what the code cannot say

Code reads without comments: names, small functions and types carry the meaning. No JSDoc
boilerplate, no comment that repeats the code, no commented-out code. Write a comment only where the
logic is genuinely surprising, and explain _why_.

:x: Don't:

```ts
/** Formats the date. */
// set page to 1
setPaging((current) => ({ ...current, page: FIRST_PAGE }));
```

:white_check_mark: Do (`shared/components/DateRangeField/DateRangeField.tsx`):

```ts
// DatePicker re-applies `value` whenever its identity changes, which would
// discard a half-selected range on every render of the parent.
const pickerValue = useMemo(() => [formatDate(from) ?? '', formatDate(to) ?? ''], [from, to]);
```

---

## 3. React

### Prefer dumb components; containers own data and state

A **container** knows how things work: it calls API hooks, owns state, handles navigation and decides
what happens on an event. A **presentational (dumb) component** knows how things look: it receives
props and renders Carbon components. It never fetches, never navigates on its own and holds only
state that is purely visual or a not-yet-submitted form draft.

- Containers are named `<Unit>Container.tsx`; the presentational component is `<Unit>.tsx`.
- A route component (`<Feature>Page.tsx`) only composes layout and containers.
- Logic that combines API hooks with UI state and is needed twice becomes a hook in `hooks/`
  (`useSerieStatusAction`). A hook returns data and callbacks, never JSX.
- Dumb components are easy to test: pass props, assert on the screen.

:x: Don't:

```tsx
export const SerieEditModal: React.FC<{ serieId: number }> = ({ serieId }) => {
  const serie = useSerieDetail(serieId); // a dialog that fetches and saves by itself
  const updateSerie = useUpdateSerie();
  // 200 lines of form markup
};
```

:white_check_mark: Do (`features/Serie/components/SerieEditModal/`):

```tsx
// SerieEditModalContainer.tsx — how it works
export const SerieEditModalContainer: React.FC<Props> = ({ serie, onClose }) => {
  const fyzici = useUzivatele('Fyzik');
  const lekari = useUzivatele('Lekar');
  const updateSerie = useUpdateSerie();

  return (
    <SerieEditModal
      serie={serie}
      fyzici={fyzici.data ?? []}
      lekari={lekari.data ?? []}
      isSaving={updateSerie.isPending}
      errorMessages={updateSerie.isError ? getApiErrorMessages(updateSerie.error) : undefined}
      onSubmit={(request) =>
        updateSerie.mutate({ serieId: serie.serieID, request }, { onSuccess: onClose })
      }
      onClose={onClose}
    />
  );
};

// SerieEditModal.tsx — how it looks: props in, Carbon markup out
```

### Keep components small

No 300-line components. When a component grows past roughly 150 lines or a JSX block needs a comment
to be understood, extract a part of it into its own component (`SerieTable` → `SerieTableToolbar`,
`SerieTableRow`, `SerieStatusCells`). Extract real components — not functions that return JSX
snippets.

:x: Don't:

```tsx
export const SerieDetail: React.FC<Props> = ({ serie }) => (
  <Stack gap={8}>
    {renderHeader(serie)}
    {renderAudit(serie)}
  </Stack>
);

function renderAudit(serie: SerieDetail): React.ReactElement {
  /* a lot of JSX */
}
```

:white_check_mark: Do:

```tsx
export const SerieDetail: React.FC<Props> = ({ serie }) => (
  <Stack gap={8}>
    <SerieDetailHeader serie={serie} />
    <SerieAudit serie={serie} />
  </Stack>
);
```

### Minimize `useEffect`

`useEffect` is an escape hatch for synchronizing with something outside React. Do not use it for logic
that can be expressed differently — it causes extra renders, duplicated state and code that is hard to
follow.

- **Server data** comes from TanStack Query hooks, never from a fetch inside an effect.
- **Derive values during render** instead of copying them into state with an effect.
- **Put event logic into event handlers** (click, submit, mutation `onSuccess`), not into an effect
  that watches state.
- **Reset state with `key`** or by mounting the component only while it is needed.
- **External stores** are read with `useSyncExternalStore` (`features/Auth/AuthProvider.tsx`).

:x: Don't:

```tsx
const [draft, setDraft] = useState(kurz);
useEffect(() => {
  setDraft(kurz); // copies props into state on every change
}, [kurz]);

useEffect(() => {
  if (createSerie.isSuccess) navigate(getSerieDetailPath(createSerie.data.serieID));
}, [createSerie.isSuccess]);
```

:white_check_mark: Do:

```tsx
// the row renders the query data; the mutation updates the cache optimistically
<Checkbox checked={kurz.naplanovano} onChange={(_event, { checked }) => onChange({ naplanovano: checked })} />;

// the reaction to a user action lives in the handler
createSerie.mutate(request, { onSuccess: onCreated });

// a dialog is mounted only while it is open, so its form state starts fresh every time
{
  isEditOpen && <SerieEditModalContainer serie={serie} onClose={() => setIsEditOpen(false)} />;
}

// a different series gets a fresh component
<SerieDetailContainer key={serieId} serieId={serieId} onClose={close} />;
```

### Minimize `useMemo` and `useCallback`

Memoize only for a real need: an expensive computation over thousands of items, or a reference that
must stay stable for a third-party component or a `memo()` child. Otherwise the bookkeeping costs more
than the recomputation and the code gets harder to read. A memoization that is needed gets a comment
saying why.

:x: Don't:

```tsx
const canSave = useMemo(() => name.trim() !== '', [name]);
const handleClose = useCallback(() => setIsCreateOpen(false), []);
```

:white_check_mark: Do:

```tsx
const canSave = name.trim() !== '';

<Modal onRequestClose={() => setIsCreateOpen(false)} />;
```

### Hoist constants and pure functions out of components

Objects, arrays and functions that do not depend on props, state or hooks are defined outside the
component body — as constants at the top of the file or helpers at the bottom.

:x: Don't:

```tsx
export const SerieListContainer: React.FC = () => {
  const defaultPaging = { page: 1, pageSize: 20 };
  const toRow = (serie: SerieListItem) => ({ id: String(serie.serieID) });
  // ...
};
```

:white_check_mark: Do:

```tsx
const DEFAULT_PAGING: SeriePaging = { page: FIRST_PAGE, pageSize: 20 };

export const SerieListContainer: React.FC = () => {
  // ...
};

function toSortableRow(serie: SerieListItem): SortableRow {
  // ...
}
```

Values that depend on `t` (table headers, option labels) are built inside the component — that is
fine.

### Destructure component properties

:x: Don't: `export const SerieAudit: React.FC<SerieAuditProps> = (props) => { props.serie … }`

:white_check_mark: Do: `export const SerieAudit: React.FC<SerieAuditProps> = ({ serie }) => { … }`

### Use `<></>` instead of `<React.Fragment>`

Use the long form only when the fragment needs a `key`.

### Prefer `condition && <Component />`

:x: Don't: `{hasError ? <ErrorNotification title={t('LoadingFailed')} /> : null}`

:white_check_mark: Do: `{hasError && <ErrorNotification title={t('LoadingFailed')} />}`

Make sure the condition is a boolean — `{items.length && …}` renders `0`.

### Provide a hook instead of calling `useContext` directly

A context is created together with its provider and a hook that throws a meaningful error when the
provider is missing. The context object itself is not exported.

:white_check_mark: Do (`features/Auth/AuthProvider.tsx`):

```tsx
const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  // ...
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
```

### Keep browser storage behind the session store

Nothing reads or writes `localStorage`/`sessionStorage` directly (ESLint forbids it). The signed-in
user comes from `useAuth()`; the token is attached to requests by `src/api/client.ts`; a `401` clears
the session and `RequireAuth` sends the user to the login page.

---

## 4. Carbon and styling

### Build the UI from Carbon components

Use the components and layout primitives of `@carbon/react`: UI Shell (`Header`, `SideNav`), `Grid`,
`Stack`, `DataTable` (toolbar, search, sorting) with `Pagination`, `Modal`, `Tag`, `ProgressIndicator`,
`InlineNotification`, `DatePicker`, `ComboBox`, `Select`, `Tile`, `Tabs`, `Accordion`,
`DataTableSkeleton`, `SkeletonText`, `InlineLoading`, icons from `@carbon/icons-react`, charts from
`@carbon/charts-react`.

Do not write your own presentational components (buttons, badges, cards, tables, dialogs). A component
in `shared/components` is allowed when it **composes** Carbon components for a need that repeats —
check there first:

| Need                                         | Use                                        |
| -------------------------------------------- | ------------------------------------------ |
| Date input with ISO value                    | `DateField`, `DateRangeField`              |
| Select of a codebook entry (id or nothing)   | `CodebookSelect`                           |
| Label–value list                             | `DefinitionList`                           |
| Error message, optionally with API messages  | `ErrorNotification`                        |
| Status with a semantic icon                  | `StatusIndicator`                          |
| Table pagination with Czech texts            | `TablePagination`                          |
| List with a detail pane next to it           | `MasterDetailLayout`                       |
| Padded page with a title                     | `PageLayout`                               |

:x: Don't:

```tsx
<div className={styles.badge}>{t('StatusActive')}</div>
<table className={styles.table}>…</table>
```

:white_check_mark: Do:

```tsx
<Tag type="green">{t('StatusActive')}</Tag>
<DataTable rows={rows} headers={headers} isSortable>…</DataTable>
```

### Adjust Carbon through its props, not through CSS

Use the API of the component (`kind`, `size`, `type`, `hideLabel`, `gap`, …) to change how it looks.
Do not override Carbon class names from a feature. The only global overrides live in `src/index.scss`,
each with a comment explaining why it is needed.

### Where layout CSS is unavoidable, use a co-located SCSS module with Carbon tokens

- One small `<Component>.module.scss` next to the component, for **layout only** (padding of a pane,
  a wrapping flex row, a grid of two panes, truncation).
- Use Carbon tokens: `@use '@carbon/react/scss/spacing'`, `…/theme`, `…/type`, `…/breakpoint`.
- No inline `style={{…}}` (ESLint forbids the `style` prop), no hard-coded colors, no pixel font
  sizes, no global class names.
- Use logical properties (`inline-size`, `padding-block-start`, `margin-inline-start`).

:x: Don't:

```tsx
<div style={{ display: 'flex', gap: 8, borderRight: '1px solid #e0e0e0' }}>
```

:white_check_mark: Do (`shared/components/MasterDetailLayout/MasterDetailLayout.module.scss`):

```scss
@use '@carbon/react/scss/breakpoint' as *;
@use '@carbon/react/scss/theme' as *;

.withDetail {
  @include breakpoint(lg) {
    grid-template-columns: minmax(0, 9fr) minmax(0, 11fr);

    .detail {
      border-inline-start: 1px solid $border-subtle;
    }
  }
}
```

### Show every state

A container renders something meaningful for each state of its data: loading (`DataTableSkeleton`,
`SkeletonText`), error (`ErrorNotification`), empty (a text such as `NoSerieFound`) and success. A
mutation shows progress (`loadingStatus` of `Modal`, `InlineLoading`) and its failure.

### Mount a `Modal` only while it is open

`{isOpen && <SerieCreateModalContainer … />}` with `open` set on the `Modal`. The dialog and its data
hooks exist only when needed and its form state is fresh every time.

---

## 5. API layer

Components never call `axios` or `fetch` (ESLint forbids importing `axios` outside `src/api`). All
server communication goes through hooks from `src/api`.

### One module per backend resource

`src/api/<resource>.ts` contains, in this order: constants and **query keys**, request/response
**types** (aliases of the generated `Schemas[...]`, see [Take API types from the API layer](#take-api-types-from-the-api-layer)),
exported **hooks**, private helpers. The backend serialises camelCase and omits `null`, so a
nullable field is optional in the response type (`ovs?: string`).

```ts
export const SERIE_KEYS = {
  all: ['serie'],
  list: (params: SerieListParams) => ['serie', 'list', params] as const,
  detail: (serieId: number) => ['serie', 'detail', serieId] as const,
} as const;

export function useSerieDetail(serieId: number): UseQueryResult<SerieDetail> {
  return useQuery({
    queryKey: SERIE_KEYS.detail(serieId),
    queryFn: () => apiClient.get<SerieDetail>(`/serie/${serieId}`).then(getData),
    enabled: serieId > 0,
  });
}
```

### Query keys come from the key factory

Never write a query key inline in a component or in another module. A mutation invalidates by the key
factory of the resource it changes — and of every resource that shows the same data
(`useArchiveSerie` invalidates the series and the patient details that list them).

:x: Don't: `queryClient.invalidateQueries({ queryKey: ['serie'] })` in a component.

:white_check_mark: Do: the mutation hook does it — `onSuccess: () => invalidateSerieQueries(queryClient)`.

### Return the invalidation promise from `onSuccess`

The mutation then stays pending until the affected queries are fresh, so a dialog closes over
up-to-date data.

### Use an optimistic update only for inline edits

Inline controls that must react immediately (the checkboxes and selects of a course row) update the
cache in `onMutate`, roll back in `onError` and invalidate in `onSettled` — see `useUpdateKurz`.
Dialogs with a Save button do not need it.

### Show the messages of the API

Validation errors come as `400 { type: 'ValidationError', errors: { field: [messages] } }` or
`{ error: 'message' }`. A container passes `getApiErrorMessages(mutation.error)` to
`ErrorNotification` so the user reads the reason, not only "saving failed".

---

## 6. Internationalization (i18n)

The UI is Czech (`cs`), the only locale for now. All texts live in
`src/i18n/locales/cs/<namespace>.json`; translation keys are type-checked, so a missing or misspelled
key is a compile error.

### All user-facing strings are i18n-ready

:x: Don't:

```tsx
<Button>Nová série</Button>
<TextInput labelText="Název série" placeholder="např. C1" />
```

:white_check_mark: Do:

```tsx
const { t } = useSerieTranslation();

<Button>{t('NewSerie')}</Button>
<TextInput labelText={t('FieldSerieName')} placeholder={t('FieldSerieNamePlaceholder')} />
```

### Localize `aria-label` and the built-in texts of Carbon

Texts for assistive technologies are user-facing texts. That includes the English defaults built into
Carbon components: pass `closeButtonLabel` to `Modal`, `iconDescription`/`label` to icon buttons,
`labelText` to hidden-label inputs, and `translateWithId` where Carbon offers it
(`shared/utils/carbonTranslations.ts`).

:x: Don't:

```tsx
<IconButton label="Archive" kind="ghost"><Archive /></IconButton>
<Modal open modalHeading={t('NewSerie')} />  {/* close button announces "Close" */}
```

:white_check_mark: Do:

```tsx
<IconButton label={t('ArchiveKurz', { name })} kind="ghost"><Archive /></IconButton>
<Modal open modalHeading={t('NewSerie')} closeButtonLabel={t('Close')} />
```

### Use PascalCase for translation keys

i18next falls back to the key when a translation is missing. `AlertResetFailed` on the screen is
obviously a bug; a natural-language key would hide it. PascalCase keys are also easy to search for.

:x: Don't: `"Uložení se nezdařilo": "Uložení se nezdařilo"`, `"saving_failed": "…"`

:white_check_mark: Do: `"SavingFailed": "Uložení se nezdařilo"`

### Put feature strings into the feature namespace

A string used by one feature goes to that feature's file (`serie.json`, `pacient.json`, `codebooks.json`,
`statistics.json`, `import.json`, `legacyMigration.json`, `auth.json`). Strings used by several features
or by `shared`/`app` go to `common.json`.

### Avoid duplicate translations

Before adding a string, search the `locales` folder for `: "your text"`.

1. Not found — add it to your feature namespace.
2. Found in `common.json` — use that key; your feature hook finds it through the fallback.
3. Found in another feature namespace — move it to `common.json` and use it from both features.

Check the meaning first: the same Czech word used in a different sense is a different string and gets
its own key.

### Use a single translation hook per component

Every namespace has a hook in `src/i18n/hooks.ts` (`useSerieTranslation`, `useCommonTranslation`, …).
Feature hooks fall back to `common`, so one hook is always enough.

:x: Don't:

```tsx
const { t } = useSerieTranslation();
const { t: tCommon } = useCommonTranslation();

<Button onClick={onClose}>{tCommon('Cancel')}</Button>;
```

:white_check_mark: Do:

```tsx
const { t } = useSerieTranslation();

<Button onClick={onClose}>{t('Cancel')}</Button>; // resolved from common.json
```

### Avoid nested translation keys

Keep the files flat. Nested keys are harder to search for and invite duplicates.

:x: Don't:

```json
{ "Kurz": { "Columns": { "Name": "Název" } } }
```

:white_check_mark: Do:

```json
{ "KurzColumnName": "Název" }
```

### Do not compute translation keys at run time

The first argument of `t` is always a string literal. A key that is stored in a variable or built by
concatenation cannot be found by searching and will be deleted as "unused" one day.

:x: Don't:

```tsx
const NAV_ITEMS = [{ to: ROUTE.serie, labelKey: 'NavSerie' }];
{
  NAV_ITEMS.map((item) => <SideNavLink>{t(item.labelKey)}</SideNavLink>);
}

t(`Status${serie.archivovano ? 'Archived' : 'Active'}`);
```

:white_check_mark: Do:

```tsx
const items = [{ to: ROUTE.serie, label: t('NavSerie') }];

serie.archivovano ? t('StatusArchived') : t('StatusActive');
```

### Use mapping functions for backend-supplied strings

Statuses, roles and other enum strings from the API are never passed to `t` directly and never shown
raw. A mapping function turns each known value into a static translation and decides what an unknown
value becomes. Inside a component use the `t` of the hook; outside a component use a fixed function
from `src/i18n/tFunctions.ts`.

:x: Don't:

```tsx
<Tag>{zaznam.stav}</Tag>
<Tag>{t(zaznam.stav)}</Tag>
```

:white_check_mark: Do:

```ts
const localizeImportStav = (stav: string): string =>
  ({
    Prijato: t('ImportStavPrijato'),
    Zpracovano: t('ImportStavZpracovano'),
    Duplicita: t('ImportStavDuplicita'),
    Zamitnuto: t('ImportStavZamitnuto'),
    Chyba: t('ImportStavChyba'),
  })[stav] ?? t('ImportStavUnknown');
```

See `shared/utils/localizeUzivatel.ts` (roles) and `shared/utils/carbonTranslations.ts` (message ids of
Carbon).

### Use proper pluralization

Czech has four plural categories (`one`, `few`, `many`, `other`). Let i18next choose: define the forms
with suffixes and pass `count`.

:x: Don't:

```json
{ "Record": "záznam", "Records": "záznamů" }
```

```ts
count === 1 ? t('Record') : t('Records');
```

:white_check_mark: Do:

```json
{
  "RecordsWithCount_one": "{{count}} záznam",
  "RecordsWithCount_few": "{{count}} záznamy",
  "RecordsWithCount_many": "{{count}} záznamu",
  "RecordsWithCount_other": "{{count}} záznamů"
}
```

```ts
t('RecordsWithCount', { count });
```

### Do not build sentences from translated pieces

Do not concatenate translations or interpolate one translation into another — word order and
inflection differ between languages. Write the whole sentence as one string; interpolate only data
(names, dates, numbers).

:x: Don't:

```ts
`${t('Archive')} ${t('Serie')} ${serie.name}`;
t('UserWithRole', { fullName, role: t('RoleFyzik') });
```

:white_check_mark: Do:

```json
{
  "ArchiveSerieNamed": "Archivovat sérii {{name}}, {{pacient}}",
  "UzivatelFyzik": "{{fullName}} (fyzik)",
  "UzivatelLekar": "{{fullName}} (lékař)"
}
```

### Use `<Trans>` for styling inside a translation

:x: Don't:

```tsx
<p>
  {t('ArchiveSeriePrefix')} <strong>{serie.name}</strong> ({serie.pacientFullName})?
</p>
```

:white_check_mark: Do:

```json
{ "ArchiveSerieConfirmation": "Archivovat sérii <strong>{{name}}</strong> ({{pacient}})?" }
```

```tsx
<Trans t={t} i18nKey="ArchiveSerieConfirmation" values={{ name: serie.name, pacient: serie.pacientFullName }} />
```

---

## 7. Unit tests

Vitest, Testing Library (`@testing-library/react`, `user-event`, `jest-dom`), jsdom and MSW. Tests run
in the `Europe/Prague` time zone.

### Layout

- A test sits next to its unit: `SerieTable.tsx` → `SerieTable.test.tsx`, `date.ts` → `date.test.ts`.
- `src/test/` — `setup.ts`, `Providers.tsx`, `renderWithProviders.tsx` (`renderWithProviders`,
  `renderHookWithProviders`), `mockEndpoint.ts`.
- `src/test/mocks/<resource>.ts` — data factories (`mockSerieListItem`) and endpoint mocks
  (`mockGetSerieList`) of the API layer.
- `src/features/<Feature>/test/mocks/` — mock data and mock sets of one feature
  (`mockSerieDetailPageRequests`, `mockSerieFormValues`).
- Big mock data never lives inside a test file.

### Prefer real providers over mocks

Render with `renderWithProviders` / `renderHookWithProviders`. They wrap the unit in the real
QueryClient, i18n, auth and router providers. HTTP is the only thing that is replaced: pass endpoint
mocks in `mocks`. Never `vi.mock` an API hook, `axios`, the router or a context hook.

:x: Don't:

```tsx
vi.mock('../../../../api/serie', () => ({
  useSerieList: () => ({ data: mockPagedResult([mockSerieListItem()]) }),
}));
vi.mock('react-router', () => ({ useNavigate: () => mockNavigate }));
```

:white_check_mark: Do:

```tsx
renderWithProviders(
  <Routes>
    <Route path="/serie" element={<SerieListContainer selectedSerieId={undefined} />} />
    <Route path="/serie/:id" element={<p>Detail série</p>} />
  </Routes>,
  {
    route: '/serie',
    session: mockAuthSession(),
    mocks: [mockGetUzivatele(), mockGetSerieList({ result: mockPagedResult([serie]) })],
  }
);
```

Direct mocking (`vi.spyOn`, `vi.fn`) is right only for what cannot run in jsdom (a missing browser
API such as a file download) and for callbacks passed as props.

### Bound every endpoint mock

An endpoint mock answers **one** request. A second request to the same endpoint needs a second mock
(listed in the order of the requests) or an explicit `maxUsageCount`. A request without a mock fails
the test. This way a test documents exactly which requests the unit makes — including the refetch
after a mutation — and an unexpected extra request is caught.

:x: Don't: `mockGetSerieList({ maxUsageCount: Number.POSITIVE_INFINITY })`

:white_check_mark: Do:

```ts
mocks: [
  mockGetSerieList({ result: mockPagedResult([serie]) }), // first load
  mockArchiveSerie({ serieId: 5 }),
  mockGetSerieList({ result: mockPagedResult([]) }), // reload after archiving
];
```

Requests that differ only by a query parameter get one mock each
(`mockGetKurzy({ archived: false })`, `mockGetKurzy({ archived: true })`).

### Only mock what is relevant

Mock factories have defaults for everything; a test overrides only what it is about.

:x: Don't:

```ts
const serie: SerieListItem = { serieID: 1, pacientID: 1, rodneCislo: '…', /* 12 more irrelevant lines */ };
```

:white_check_mark: Do:

```ts
mockSerieListItem({ ovs: '2026-03-08' });
mockGetSerieDetail({ serieId: 99, status: 404 });
mockCreateSerie({ onRequest }); // assert on the request with `onRequest`
```

### Name the top-level `describe` after the unit

One top-level `describe` per file, named after the component, hook or function. Keep nesting small:
flat `it()` and `it.each()`; a nested `describe` only for a group that shares a situation.

### Write descriptions that read like a specification

A reader of the test names learns how the unit behaves without opening the implementation. Put the
situation into `describe('when …')` and the expected behaviour into `it('should …')`.

:x: Don't:

```ts
it('works', …);
it('handles archive failure', …);
```

:white_check_mark: Do:

```ts
describe('when the user archives a series', () => {
  it('should ask for confirmation, archive it and reload the list', …);
  it('should explain that archiving failed and keep the confirmation open', …);
});
```

### Prefer DAMP to DRY

Tests use descriptive and meaningful phrases even if they repeat. Write literals into the test instead
of sharing variables across the file; the reader should not scroll to understand one test. A small
render helper at the bottom of the file is fine.

### Query like a user, and prefer exact strings

Find elements by role, label and text — in that order. Do not use `data-testid`. Use exact strings
from the Czech locale; a regex is justified only for dynamic content.

:x: Don't:

```ts
screen.getByTestId('save-button');
screen.getByRole('button', { name: /ulož/i });
```

:white_check_mark: Do:

```ts
screen.getByRole('button', { name: 'Uložit' });
screen.getByRole('combobox', { name: 'Fyzik stažení' });
expect(downloadedFileNames[0]).toMatch(/^serie-export-\d{4}-\d{2}-\d{2}\.xlsx$/); // dynamic date
```

### Tests use the real translations

Assert on the real Czech strings. Never import `i18next`, the i18n setup, translation hooks or locale
files into a test (ESLint forbids it), and never mock `t`.

### Prefer `toBeVisible()` to `toBeInTheDocument()`

`toBeVisible()` also fails when the element is present but hidden. Keep `toBeInTheDocument()` for the
rare hidden-but-present element (assistive text) and `not.toBeInTheDocument()` for absence.

### Use `expect` for expectations, `findBy` for waiting

An assertion at the end of a test is an `expect`. To merely wait for an element before interacting
with it, use `await screen.findBy…`.

:x: Don't:

```ts
screen.getByText('Svoboda Petr'); // an assertion without expect
await waitFor(() => expect(screen.getByRole('button', { name: 'Upravit' })).toBeInTheDocument());
```

:white_check_mark: Do:

```ts
expect(await screen.findByText('Svoboda Petr')).toBeVisible();
await userEvent.click(await screen.findByRole('button', { name: 'Upravit' }));
```

### Use `userEvent`, keep tests deterministic

Simulate the user with `@testing-library/user-event`, not `fireEvent`. No `Math.random()`, no
dependence on the current date: pass `today` as a prop or argument.

### What to test

- **Pure functions** (`utils/`): every branch, with `it.each` tables.
- **Presentational components**: what is shown for the given props, and which callback is called with
  which arguments.
- **Containers and pages**: the flows — load, error, user action → request → result on the screen —
  with endpoint mocks.
- **API hooks**: the request (path, query, body) and what is invalidated afterwards.

---

## 8. Tooling and dependencies

### Scripts (run in `frontend/`)

| Script                  | What it does                                               |
| ----------------------- | ---------------------------------------------------------- |
| `npm run dev`           | Vite dev server; `/api` and `/public` proxy to `:5000`     |
| `npm run build`         | type check + production build into `dist/`                 |
| `npm run preview`       | serve the production build                                 |
| `npm run typecheck`     | `tsc --noEmit`                                             |
| `npm run lint`          | ESLint with zero warnings allowed + unused-code check      |
| `npm run lint:fix`      | ESLint with auto-fix                                       |
| `npm run format`        | Prettier, write                                            |
| `npm run format:check`  | Prettier, check only                                       |
| `npm run test`          | all tests once                                             |
| `npm run test:watch`    | tests in watch mode                                        |
| `npm run test:coverage` | tests with a coverage report                               |

Before handing over a change, all of these pass:
`npm run typecheck && npm run lint && npm run format:check && npm run test && npm run build`.

### Do not silence the tools

No `eslint-disable`, `@ts-ignore`, `@ts-expect-error` or non-null assertion to get past a check in
production code. Fix the cause. If a rule is wrong for the project, change the rule in a separate
change.

### Pin exact dependency versions

`package.json` contains exact versions only — no `^`, no `~` (`.npmrc` sets `save-exact=true`). Add a
dependency with `npm install <name>@<version>` and commit `package-lock.json` with it. Prefer what the
stack already offers (Carbon, date helpers, TanStack Query) to a new dependency.

### Formatting

Prettier decides: 2 spaces, single quotes, semicolons, trailing commas, 80 columns. Do not format by
hand and do not argue with the formatter.

---

## 9. Recipes

### Add a page with a navigation item

1. Add the path to `ROUTE` in `src/routes.ts` (and a path builder if the path has parameters).
2. Create `src/features/<Feature>/<Feature>Page.tsx` — it composes layout and containers only.
3. Add the `<Route>` to `src/app/AppRoutes.tsx` (inside the authenticated shell).
4. Add the item to `items` in `src/app/AppShell/AppSideNav.tsx` with an icon from
   `@carbon/icons-react` and a `Nav…` label in `common.json`.
5. Extend the route and navigation tests (`AppRoutes.test.tsx`, `AppShell.test.tsx`).

### Add a list with a detail pane

Copy `features/Serie/SeriePage.tsx` and `SerieDetailPane.tsx`: a parent route renders
`MasterDetailLayout` with the list container and an `<Outlet />`; the child route renders the detail
container with `key={id}`.

### Add a feature UI unit

1. `components/<Unit>/<Unit>Container.tsx` — API hooks, state, handlers.
2. `components/<Unit>/<Unit>.tsx` (+ smaller parts) — props in, Carbon out.
3. Pure logic into `utils/<name>.ts` with `utils/<name>.test.ts`.
4. Texts into `src/i18n/locales/cs/<namespace>.json`.
5. Tests: the presentational component with props, the container with endpoint mocks.

### Add or change an endpoint

1. Types, query key and hook in `src/api/<resource>.ts`; invalidate what the change affects.
2. Data factory and endpoint mock in `src/test/mocks/<resource>.ts`.
3. Hook test in `src/api/<resource>.test.ts`: request and invalidation.

### Add a translation

1. Search the `locales` folder for the text.
2. Add a PascalCase key to the right namespace (plural suffixes when a count is involved).
3. Use it with a literal key through the hook of your namespace.
