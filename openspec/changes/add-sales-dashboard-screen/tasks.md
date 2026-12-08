## 1. SDD

- [x] 1.1 Write the proposal, the design, and the delta specs (`sales-dashboard` ADDED, `auth` MODIFIED "Menu by role").
- [x] 1.2 Run `openspec validate add-sales-dashboard-screen --strict`.

## 2. Red

- [x] 2.1 The developer writes the tests: `sales-gauge.test.ts` (ported from the app), `dashboard-api.test.ts` (schemas and query parameters), `sales-dashboard-page.test.tsx` (every scenario of the `sales-dashboard` delta, with MSW), `role-access.test.ts` and `auth-routes.test.tsx` (finance menu), `data-table.test.tsx` (row detail), and `e2e/dashboard.spec.ts` (manager and finance, desktop and 390 px, both themes, axe). Run them and confirm they fail for the missing behavior (2026-12-08: the 38 page tests, the feature tests that cannot import, 2 role-access and 2 DataTable tests failed; the finance case of `auth-routes.test.tsx` was missed in Red and updated in Green).

## 3. Green

- [x] 3.1 Create the `dashboard` feature (types, api, queries, lib, components), the page, the finance menu entry, the row detail of `DataTable`, and the default MSW handlers for `/painel/semana`, `/painel/clientes-em-atraso` and `/contratos`; rerun the tests until they pass (798 unit tests and the dashboard and sign-in e2e passed).

## 4. Refactor

- [x] 4.1 Review names (English only), comments (only where needed), and duplication, keeping the behavior; rerun the tests (one unused class helper removed from the page; 38 page tests passed).

## 5. Consolidation

- [x] 5.1 Write `docs/changes/add-sales-dashboard-screen.md` from the template and evaluate an ADR.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`, and record the results with the date (2026-12-08, all passed; see the change summary).

## 6. Review fixes

- [x] 6.1 Update the delta: the week navigation stays while another week loads or fails, and each notice states its date once.
- [x] 6.2 Red: page tests for pressing "‹" twice while a week loads, a past week that fails, and the notice texts; run them and confirm they fail (2026-12-08: the 3 tests failed, 37 passed).
- [x] 6.3 Green: keep the previous week while the next one loads, name the chosen week from the address, and write the notice status with its date (40 page tests and 800 unit tests passed).
- [x] 6.4 Rerun the gates and the e2e, and record the results (2026-12-08, all passed; see the change summary).
