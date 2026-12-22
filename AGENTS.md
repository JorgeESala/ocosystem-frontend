# AGENTS.md

Compact guide for OpenCode sessions working in this repo. Skip this file if the
work is trivial.

## Quick start

```bash
npm run dev        # Vite dev server (HMR)
npm run typecheck  # tsc -b (fast local typecheck)
npm run build      # tsc -b && vite build (CI; run locally for build-risk changes)
npm run lint       # eslint . (CI; lint changed files locally)
npm run format     # prettier . --write
npm run test       # vitest run (unit/component tests)
npm run test:watch # vitest in watch mode
npm run e2e        # playwright test (E2E, starts dev server automatically)
npm run e2e:smoke  # mocked smoke suite (no backend)
```

**Testing**: Vitest for unit/component tests (jsdom), Playwright for E2E
(chromium). Tests live in `__tests__/` co-located with features, and `e2e/` for
E2E specs. Run `npx playwright install chromium` once to install the browser.

## Stack

- React 19 + TypeScript (strict, `noUnusedLocals`, `noUnusedParameters`)
- Vite 7, Tailwind 4, flowbite-react 0.12
- TanStack Query 5 (global `QueryClient` in `src/App.tsx`)
- React Router 7 (`BrowserRouter` in `main.tsx`)
- axios with request/response interceptors in `src/shared/api/http.ts`
- react-hook-form for batch/movement forms; plain `useState` for the expense
  modal forms (`ExpenseEntryForm` + `*Fields.tsx`)
- date-fns + dayjs + react-day-picker (Flowbite's `Datepicker`)

## Path alias

`@/*` → `src/*`. Set in `vite.config.ts`, `tsconfig.app.json`,
`tsconfig.node.json`. Always use `@/...` instead of long `../../` chains.

## Multi-tenancy is URL-driven

The axios request interceptor in `src/shared/api/http.ts` inspects
`window.location.pathname` and sets the `X-Business-Code` header from this
prefix map:

- `/business/sucursales` → `branches`
- `/business/pollo-vivo` → `live_chicken`
- `/business/huevo` → `egg`
- `/business/pig` → `pig`
- `/business/groceries` → `groceries`
- otherwise → `public`

`BusinessRoutes.tsx` keys the in-app switch on `useParams().slug`; the
`BusinessRoutesWrapper` re-mounts the subtree on slug change via `key={slug}`.

**Implication for new features**: do not add a tenant picker. Just add a new
slug → code mapping in `TENANT_MAP` if needed. Components in
`src/features/<x>/` that must be multi-tenant accept a `unitType` prop and use
it to scope query keys (see `expense.keys.ts`, `batch` `unitConfig.tsx`).

## Routes / business slugs

`src/business/business.types.ts` defines the source-of-truth `BusinessType`
union. `src/business/business.config.ts` maps slugs to menu items, icons, and
labels. `src/routes/businessSlugMap.ts` maps URL slugs to `BusinessType`.

Current slugs: `sucursales`, `pollo-vivo`, `cerdo`, `huevo`, `verduras`,
`abarrotes`. Add new slugs in all three places consistently.

## Feature folder layout

`src/features/<feature>/` is the standard structure. The expenses feature is
the most complete reference:

```
src/features/expenses/
  api/         # <feature>.api.ts, <feature>.keys.ts, <feature>.queries.ts
  components/  # ExpenseFilters, ExpenseModal, ExpensesTable, FilterChipGroup, ...
  config/      # filterConfig.ts (chip options/colors), unitConfig.ts
  pages/       # ExpensesPage.tsx (unit-typed, takes unitType prop)
  types/       # expense.types.ts
  utils/       # expense-summary.ts
```

`core/` holds cross-feature primitives (api types, clients, vehicles, routes,
cedis, suppliers). `shared/` holds the axios instance, auth events, and a
(stub) `tenant-store.ts`. `services/api.ts` is a legacy dump of types and
fetchers being migrated; do not add new code there.

## Auth

Token + user live in `localStorage`. `useAuth()` from
`src/context/AuthContext.tsx` exposes `{ token, user, login, logout,
isAuthenticated }`. The axios response interceptor dispatches an
`unauthorized` window event on 401; `AuthContext` listens and logs out. Don't
catch 401s in feature code — let the interceptor handle it.

`user.allowedBusinesses: BusinessType[]` drives the sidebar in
`components/SidebarApp.tsx`.

## i18n / copy

UI is in Spanish (e.g., "Nuevo gasto", "Buscar", "Limpiar", "Sucursales").
Datepickers use `language="es-MX"`. There is no i18n library — strings are
inlined. Stay consistent with existing labels.

## Glossary of business terms

The company uses specific Spanish terms. Never invent synonyms (e.g. "lote",
"tienda", or "ajuste" on its own). When unsure, grep the codebase before
writing UI copy.

| EN                    | ES (use this)                      |
| --------------------- | ---------------------------------- |
| batch                 | remesa                             |
| batch entry           | entrada de remesa / "Nueva remesa" |
| batch sale            | venta de remesa                    |
| branch                | sucursal                           |
| adjustment (movement) | baja / ajuste                      |
| waste / shrinkage     | merma                              |
| slaughtered birds     | matados                            |
| chicken / birds       | pollos / aves                      |
| egg units             | cajas / casilleros / piezas        |
| account payable       | cuenta por pagar                   |
| supplier              | proveedor                          |
| client                | cliente                            |
| expense               | gasto                              |
| sale                  | venta                              |
| CEDIS                 | CEDIS (do not translate)           |
| checklist             | checklist (kept in English)        |

## Code style

- **No comments.** Project preference (see commit `526b3ac "removed
comments"`). Don't add code comments, JSDoc, or file headers.
- For the EGG unit, always display piece quantities using
  `EggQuantityDisplay`
  (`src/features/batch/components/egg/EggQuantityDisplay.tsx`), which renders
  icons for 📦 cajas / 📊 casilleros / 🥚 piezas. Never use plain numbers in
  tables, charts, summary cards, or tooltips when displaying EGG unit piece
  counts. This applies to every batch, sales, expense, profit, and report
  feature that shows EGG quantities.
- Use the `flowbite-react` component library for buttons, modals, badges,
  tooltips, alerts, labels, inputs. Don't reinvent these with raw HTML unless
  you need a feature the library lacks.
- Use the `@/` alias for all internal imports.
- React Query hooks live in `*.queries.ts`. Query keys live in `*.keys.ts` as
  factory functions scoped by `unitType` (or other top-level discriminator)
  so cache invalidation can target a single tenant.
- The `react-refresh/only-export-components` ESLint rule warns on non-component
  exports from a component file — keep utility functions in `utils/`.

## Things that will trip you up

1. **`.flowbite-react/init.tsx` is auto-generated.** Don't edit it; edit
   `.flowbite-react/config.json` if you must.
2. **`.env` files are gitignored (`.env*`).** No env files are tracked since
   commit `5bdbf76`. For local dev, create `.env.development` with
   `VITE_API_URL=http://localhost:8080`; production sets `VITE_API_URL` in the
   host (e.g. Netlify/Render). `VITE_API_URL` is the only env var consumed (see
   `shared/api/http.ts`).
3. **Two route files exist**: `AppRoutes.tsx` (auth + global) and
   `BusinessRoutes.tsx` (per-business). Don't merge them; new business routes
   go in `BusinessRoutes.tsx` with a slug check.
4. **`features/shared/` is empty.** Don't add code there; use `core/` or
   `shared/`.
5. **Some forms use react-hook-form, some use plain state.** When adding a
   form, pick the pattern that matches nearby code (e.g., expense modal uses
   plain `useState` + `setForm` updater; batch/movement forms use RHF).
6. **ExpenseType is a string-literal type, not an enum.** In
   `core/api/types.ts` it's `type ExpenseType = "SERVICIOS" | ...` — you cannot
   do `ExpenseType.SERVICIOS`. Use the string literal in config arrays, and
   `ExpenseTypeLabels[<value>]` for display. `ExpenseCategoryCode` IS an enum
   and works normally.
7. **The legacy `services/api.ts` is being phased out.** New API code goes in
   `src/features/<x>/api/` or `src/core/<x>/api/` using the local `http`
   instance from `@/shared/api/http`.
8. **Backend CORS + `withCredentials: true`** is set on the axios instance —
   don't remove it.
9. **Testing charts**: in chart tests, mock `ResponsiveContainer` with
   `MockResponsiveContainer` from `@/test/rechartsMock`. flowbite and recharts
   both export `Tooltip` — alias flowbite's (`Tooltip as FlowbiteTooltip`).
   flowbite tooltip content isn't hover-testable in jsdom, so export the
   content as its own component (see `AnomalyHelpContent`).
10. **Windows PowerShell corrupts UTF-8** in this repo when writing source
    files (happened twice, e.g. `→` → `â†'`). Never write `.ts`/`.tsx` files
    via PowerShell; use the editor.
11. **Branches sales data model**: the sales-analytics API returns every
    calendar day in the range; a branch missing from that day's map means "no
    report that day" (≠ zero sales). Anomaly baselines use the median of the
    same weekday (min 3 samples, excluding the day itself).
12. **Local vitest is tuned for the dev laptop** (4-core/8-thread): the config
    caps forks at 4 and raises test/hook/teardown timeouts so loaded runs don't
    produce random 5s timeouts or a non-zero exit after a green run. Don't run
    `npm run test` concurrently with the backend's `mvn verify` on the laptop —
    use `npm run test:light` if you must. CI (Linux runners, `CI` env set) uses
    stock worker counts and is the authority on green.

## Typecheck / build before pushing

There is no pre-commit hook. Local verification is for fast feedback:

```bash
npm run test -- src/path/to/affected.test.tsx
npm run typecheck
npx eslint src/path/to/Changed.tsx
```

The full `npm run lint`, `npm run build`, and `npm run test` run in CI. Run
the full build locally only when the change touches Vite/Tailwind/TS config,
imports, assets, public files, env variables, routing, or many files.

`npm run typecheck` is `tsc -b` and is the only real typecheck. `npm run build`
runs `tsc -b && vite build`; the bundle catches asset and bundler errors, not
application logic. Do not run `npx tsc --noEmit`: the root `tsconfig.json` has
`"files": []` with project references, so that command checks nothing.

Caveats:

- `npm run lint` passes with ~160 pre-existing warnings (`no-explicit-any`,
  `exhaustive-deps`). They are expected; don't mass-fix them, keep new code
  clean. The full lint is a CI gate; locally, lint the changed files.
- `npm run test` previously hung on `src/features/batch/__tests__/BatchMovementModal.test.tsx`
  (the `useEmployees` mock returned a new array each render, re-triggering the modal's
  `reset()` effect forever). Fixed with `vi.hoisted` stable data. If a batch test hangs
  again, check mocks for unstable array references.
- Prettier is clean repo-wide: `npm run format` and `npx prettier --check .`
  are real gates. `.flowbite-react/` is prettier-ignored because it is
  regenerated on every run.

## Git

- Working branch: `dev`. `dev` is integration; `main` is production. Never
  merge feature work directly to `main`.
- Release by merging `dev` → `main`.
- After any push or merge to `main`, bring `main` back into `dev`:

  ```bash
  git fetch origin
  git checkout dev
  git merge origin/main
  git push origin dev
  ```

  If `dev` has no new work, use `git merge --ff-only origin/main` instead.
- `main` must never contain commits that `dev` lacks. Verify with:

  ```bash
  bash scripts/check-branch-sync.sh
  ```

- Never force-push or delete `main` or `dev`, and never discard unreleased `dev` work.
- Commit style: short lowercase, no period, imperative (e.g., "added a button
  to create new routes", "removed unused code"). No conventional-commits
  prefix.
- Never commit `dist/`, `node_modules/`, `.env`, or the `git-diagnostics-*.zip`
  artifact in the repo root.

## Delivery workflow

- The agent merges feature PRs to `dev` after CI is green and a self-review of
  the diff.
- The human owns `main`. Prepare the release PR with
  `gh pr create --base main --head dev --template .github/PULL_REQUEST_TEMPLATE/release.md`,
  keep it current, and merge it only when the human explicitly says "merge to
  main".
- If the human says "freeze dev", hold behavior-changing merges to `dev` until
  "unfreeze". Documentation and test-only changes may still merge.
- There are no time-based release reminders. The human decides when to release.
- Every behavior-changing or CI/infrastructure PR gets an independent review
  by the `reviewer` subagent (`opencode-go/mimo-v2.6-flash`) before merging to
  `dev`. It runs with fresh context, is read-only, and may run focused tests.
  Do not pass the implementer's reasoning or self-review. Fix blockers and
  re-review the delta. Documentation, copy, and pure styling changes may skip
  the reviewer with `[no-test]`.

## Test-driven development (required)

For any behavior change:

1. Add or update the test first.
2. Run only that test and confirm it fails for the expected reason:

   ```bash
   npm run test -- src/path/to/File.test.tsx
   npm run test -- -t "name of the behavior"
   ```

3. Implement the smallest change that makes it pass.
4. Re-run the focused test, then the affected test files. The full suite runs
   in CI:

   ```bash
   npm run test -- src/path/to/affected.test.tsx
   ```

5. Refactor only while the focused and affected tests are green.

Bug fixes start with a regression test that reproduces the bug. New components,
hooks, validation, and API behavior start with a test. Tests live in
`__tests__/` next to the code as `*.test.tsx` and use Vitest + Testing Library.
Assert behavior, not implementation details; do not delete or skip existing
assertions to make the suite pass.

Before finishing:

- [ ] The new test failed before the implementation
- [ ] The focused test passes locally
- [ ] The affected test files pass locally
- [ ] `npm run typecheck` and changed-file lint pass locally
- [ ] Full `npm run lint` and `npm run build` pass in CI
- [ ] `npm run test` passes in CI on the PR
- [ ] The changed-line coverage gate passes in CI on the PR
- [ ] `bash scripts/check-tests-changed.sh` passes in CI
- [ ] `bash scripts/check-branch-sync.sh` passes after a production release

Use `[no-test]` in the commit message only for documentation, styling-only, or
copy changes without application behavior; state the reason.

## Changed-line coverage

CI runs `npm run test:coverage`, which generates `coverage/lcov.info`, and then
runs the gate. The gate measures only the frontend lines added or changed
against a base ref, with an 80% threshold. Tests, type declarations, the Vite
entry point, type-only folders, and config data files are excluded.

The two-worker cap is intentional: a four-worker coverage run measured 160s
against 131s with two, because jsdom setup is duplicated per worker. To debug
locally:

```bash
python -m pip install diff-cover   # once
npm run test:coverage
bash scripts/check-changed-coverage.sh origin/main
```

If the check fails, add tests that execute the new lines; do not lower the
threshold or widen the exclusions without a documented reason.

## End-to-end tests

- `npm run e2e:smoke` runs the mocked `@smoke` suite on every PR. It needs no
  backend, no credentials, and no dev data. Keep it small: 4-8 critical
  journeys, not every feature.
- `e2e/cobranza-smoke.spec.ts` and `e2e/notification-mark-all-read.spec.ts` are
  real-API tests. They run nightly against `dev` and before a release, never on
  every PR and never against production.
- Real-API runs require `E2E_ENVIRONMENT=dev`, an `E2E_ALLOWED_API_HOST` that
  matches the dev backend, and a dedicated test user. `E2E_ALLOW_WRITES=false`
  for the Cobranza flow; the notification test is manual for now because it
  needs an existing unread notification and there is no seed endpoint. It
  requires `E2E_ALLOW_WRITES=true` and refuses any non-dev environment.
- The print sheet popup is covered by unit tests. The real-API smoke verifies
  the print buttons and the trip data.
- Before the first nightly run, confirm that `DEV_API_HOST` and
  `VITE_API_URL_DEV` point to the dev backend. The service name contains
  "production" but the incident report identifies it as the dev-cloud
  deployment.
- Add a `@smoke` test for a new critical user journey. Keep component behavior
  in Vitest. Use role/label selectors, and do not hardcode URLs or
  credentials.

## CI / deploys

- GitHub Actions (`.github/workflows/ci.yml`) runs `npm ci`, `lint`, `build`
  (`tsc -b` + `vite`), `vitest` with coverage, and `e2e:smoke` on every push
  to `dev`/`main` and on pull requests. Deploy jobs wait for both `test` and
  `e2e-smoke`.
- Agent gates: `.github/workflows/branch-sync.yml` fails when `main` has commits
  missing from `dev`. It runs after pushes to `dev` and on a weekday schedule,
  not on `main` pushes, because `main` is expected to be ahead until the
  post-release sync. The CI test job runs `scripts/check-tests-changed.sh` and
  fails production-code changes without test changes; use `[no-test]` in the
  commit message or PR title only for changes that genuinely need no test. It
  also runs `scripts/check-changed-coverage.sh` with an 80% threshold on changed
  lines. Branch-creation pushes compare against `origin/main`; if that base does
  not resolve, the gate fails instead of skipping.
- Deploy jobs run only after tests pass (green-only) using the Netlify action:
  `deploy-dev` on the `dev` branch, `deploy-prod` on `main`, and
  `deploy-preview` for same-repo pull requests to `dev`. The PR preview
  deploys to the dev site under the alias `deploy-preview-<PR number>`
  (`https://deploy-preview-<N>--dev-ocosur.netlify.app`), builds with
  `VITE_API_URL` set from the `VITE_API_URL_DEV` secret, and comments the URL
  on the PR. Secrets
  (`NETLIFY_AUTH_TOKEN`, `NETLIFY_DEV_SITE_ID`, `NETLIFY_PROD_SITE_ID`) are
  repository secrets, not in the repo. Fork PRs are skipped (no secrets). The
  dev backend allows preview origins through
  `cors.allowed-origin-patterns` in its dev-cloud profile.
- Build output is `dist/` (Vite), publish dir for Netlify.
- `workflow_dispatch` (Run workflow button) only works when the workflow file is
  on the default branch (`main`).
