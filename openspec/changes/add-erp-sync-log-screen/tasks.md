## 1. SDD

- [x] 1.1 Read the task, the current `erp-sync` and `auth` specs, `DESIGN.md`, and the `SyncRunPage` contract of `openapi.json` (`develop`, commit `5d2aaef`).
- [x] 1.2 Write the proposal, the `erp-sync` and `auth` deltas, the design, and these tasks. Run `openspec validate add-erp-sync-log-screen --strict`.
- [x] 1.3 Add the `customers` delta found in review: the main spec still placed "Clientes" after "Fila do financeiro". The finance menu scenario is covered by the existing menu tests in `role-access.test.ts` and `app-shell.test.tsx`; no code changed.

## 2. Red

- [x] 2.1 Developer writes the tests before production code: `role-access.test.ts` (ADMINISTRADOR menu with `/sync`, `/sync` denied to the other roles, FINANCEIRO initial page `/clientes`, `/fila` denied to every role), `status-chip.test.tsx` (the four result codes with the server text and their looks), and `erp-sync` tests with MSW (rows and Recife time, each chip, pagination in the address, past-last page, loading, error and retry, empty, and the cards list).
- [x] 2.2 Run the narrow tests and confirm they fail for the missing behavior.
  - `pnpm exec vitest run src/features/auth/__tests__/role-access.test.ts src/shared/components/ui/__tests__/status-chip.test.tsx src/features/erp-sync src/app/routes/sync-page.test.tsx src/app/auth-routes.test.tsx src/app/layout/app-shell.test.tsx`: 5 files failed and 2 passed, with 27 failing tests. The `erp-sync` suite failed to resolve `../api/get-sync-runs`; the chip had no result codes (`CHIPS[status]` undefined); the menus still listed "Fila do financeiro" and lacked `/sync`; `/sync` had no page; and the past-last address stayed at `/sync?pagina=9`.

## 3. Green

- [x] 3.1 Add the result codes to `StatusChip`.
- [x] 3.2 Add the schema, `getSyncRuns`, `syncRunsQueryOptions`, the messages, and `SyncRunList` in `erp-sync`.
- [x] 3.3 Add `sync-page.tsx`, the `/sync` route, the menu changes, and the MSW handler for `GET /sync/registros`.
- [x] 3.4 Run the narrow tests until they pass.
  - The same narrow command passed 152 tests in 7 files. `pnpm verify` passed with 783 tests in 75 files, typecheck, lint, 12 strict OpenSpec items, and the skills check. A first run failed two `order-editor` tests on a timing wait ("Unable to find role=table"); they passed alone (48 tests) and in the second full run, without any change.

## 4. Refactor

- [x] 4.1 Improve names and structure without changing behavior; keep the tests green.
  - `StatusChip` narrows the status by `label` instead of casting. `syncLogAddress` moved to `erp-sync/lib` with its own test. The rule that moves a page past the last one to the last page moved to `src/shared/lib/past-last-page.ts` (`pageToMoveTo`, with tests) and now serves `/sync` and `/pedidos`.
  - `pnpm exec tsc --noEmit` and `pnpm lint` passed. `pnpm exec vitest run src/shared src/features/erp-sync src/app/routes/sync-page.test.tsx src/app/routes/my-orders-page.test.tsx src/features/auth src/app/auth-routes.test.tsx` passed 360 tests in 46 files.

## 5. Consolidation

- [x] 5.1 Add `e2e/sync.spec.ts` with axe at desktop and 390 px, in both themes, and the finance initial page.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`, skills), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`. Record the results.
  - Results in `docs/changes/add-erp-sync-log-screen.md`. `pnpm test:coverage` failed on pre-existing timing-sensitive tests of `customer-pages.test.tsx`, which also fail on `develop` with coverage.
- [x] 5.3 Write `docs/changes/add-erp-sync-log-screen.md` from the template and evaluate the ADR.

## 6. Review fixes

- [x] 6.1 Red: two cycles of the same type that start at the same instant must both render without a duplicate key.
  - `pnpm exec vitest run src/features/erp-sync/__tests__/sync-runs.test.tsx`: 1 failed, 13 passed. React warned about two children with the same key (`iniciouEm` and `tipo`).
- [x] 6.2 Green: make the row key unique.
  - `DataTable` passes the row position to `getRowKey` as an optional second argument; the sync log key adds it. `pnpm exec vitest run src/features/erp-sync src/shared/components/ui` passed 122 tests in 19 files; `pnpm exec tsc --noEmit` and `pnpm lint` passed.

## 7. PM review fixes (PR #35)

- [x] 7.1 Merge `develop` (PR #37): the FINANCEIRO menu keeps "Clientes" and "Pedidos" first and "Painel do comercial" last, and `DataTable` keeps the `rowDetail` of #37 with the row position in `getRowKey`.
- [x] 7.2 Update the `auth` delta and the design: `/fila` takes a signed-in user to the initial page of their role instead of an access denial.
- [x] 7.3 Red: `lastPage()` in `past-last-page.test.ts`; `/fila` redirects FINANCEIRO to `/clientes` and ADMINISTRADOR to `/usuarios` in `auth-routes.test.tsx`; `e2e/sync.spec.ts` expects `/clientes` after `/fila`.
  - `pnpm exec vitest run src/shared/lib/past-last-page.test.ts src/app/auth-routes.test.tsx`: 5 failed and 25 passed. `lastPage is not a function`, and `/fila` showed the access denial instead of the "Clientes" and "Usuários" headings.
- [x] 7.4 Green: export `lastPage()` from `past-last-page.ts`; replace the `/fila` route with a redirect to `/` and remove `finance-queue-page.tsx`.
  - The same narrow command, with `src/features/auth`, passed 126 tests in 11 files; `pnpm exec tsc --noEmit` passed.
- [x] 7.5 Refactor: use `lastPage()` in `pageToMoveTo`, `sync-run-list.tsx`, `order-list.tsx`, and `paginate.ts`.
  - `pnpm exec vitest run src/shared/lib src/features/erp-sync src/features/orders/__tests__ src/app/routes/sync-page.test.tsx src/app/routes/my-orders-page.test.tsx src/app/auth-routes.test.tsx` passed 381 of 382; the timing-sensitive `order-editor` test "refuses a 51st line" failed under load and passed alone (48 tests).
- [x] 7.6 Local code review: after the merge of #37 the FINANCEIRO menu also lists "Painel do comercial". The `auth` and `customers` deltas and `e2e/sync.spec.ts` now say so; the e2e test "finance starts at Clientes and does not see the finance queue" failed at the menu check before (`toHaveText(["Clientes", "Pedidos"])` against three links).

## 8. PM review fixes, second round (PR #35)

- [x] 8.1 Update the `erp-sync` delta and the design: loading instead of the empty message while a page past the last moves, focus and "Página X de Y." after a page change, pages above 10000, unknown result codes, and wrapping chip text.
- [x] 8.2 Red: tests for each scenario in `sync-page.test.tsx`, `sync-runs.test.tsx`, `status-chip.test.tsx`, and `paginate.test.ts`.
  - `pnpm exec vitest run src/shared/components/ui/__tests__/status-chip.test.tsx src/features/erp-sync src/shared/lib/paginate.test.ts src/app/routes/sync-page.test.tsx`: 8 failed, 87 passed. `parsePage` returned 10001 and 1e20; `/sync?pagina=99999999999999999999` stayed on that address; "Página 3 de 3." did not exist; the schema refused `CANCELADA` and the chip crashed on it; the chip text had no `break-words`. The test of the empty message passed at first because it checked before the page changed; it now waits for the request of page 3 and fails ("Carregando sincronizações…" not found).
- [x] 8.3 Green: the minimal code for each test.
  - `parsePage` caps at `MAX_PAGE` (10000); `sync-page.tsx` shows the loading state for an empty placeholder; `SyncRunList` focuses "Página X de Y."; `resultado` is `z.string()` and `StatusChip` falls back to the informative chip; the server text sits in a `min-w-0 break-words` span. The same narrow command with `src/shared/lib` passed 164 tests in 20 files; `pnpm exec tsc --noEmit` passed.
- [x] 8.4 Refactor: `lastPage()` moves to `paginate.ts`; the row key is the row position alone.
  - `pnpm exec vitest run src/shared src/features/erp-sync src/app/routes/sync-page.test.tsx src/app/routes/my-orders-page.test.tsx` passed 274 tests in 37 files; `pnpm exec tsc --noEmit` and `pnpm lint` passed.
- [x] 8.5 Run the gates one at a time and record them in `docs/changes/add-erp-sync-log-screen.md`.
- [x] 8.6 `e2e/sync.spec.ts`: wait for the request of page 2 and the focus on "Página 2 de 2." before reading the list. Page 2 of the fake API repeats a cycle of page 1, so the check passed on the placeholder and read the request list too early; it failed once at 390 px in light theme. `pnpm exec playwright test e2e/sync.spec.ts --repeat-each=3` passed 18 of 18.
