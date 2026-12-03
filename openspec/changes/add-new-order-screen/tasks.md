# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `orders` spec, and the design, with the decisions of the task and the developer's answers of 2026-12-01 (send-button reasons, save errors, orders that no longer accept changes).
- [x] 1.2 Run `pnpm spec:validate`. 2026-12-01: 4 passed, 0 failed.

## 2. Setup

- [x] 2.1 Run `pnpm gen:feature orders`; keep `types/orders.ts` and `queries/orders-query.ts`, keep `api/get-orders.ts` for FRONT-06, and delete `components/orders-card.tsx` and its test.

## 3. Red

- [x] 3.1 Developer writes unit tests with MSW for every scenario of `specs/orders/spec.md`, for the API functions and query options, for `formatTime` and `UsageBar`, and for the role access of the three roles that create or read orders.
- [x] 3.2 Developer updates `src/app/routes/customer-pages.test.tsx`: "+ Novo pedido" now opens the draft and lands on `/pedidos/<id>/editar`.
- [x] 3.3 Developer writes `e2e/new-order.spec.ts`: desktop and 390 px, light and dark theme, axe, no horizontal scroll at 390 px.
- [x] 3.4 Run the tests and confirm that they fail for the expected reason. 2026-12-01: typecheck and lint pass with `Not implemented` skeletons (API functions, `OrderDraftOpener`, `OrderEditor`, `formatTime`, `UsageBar`, the edit page). Unit and route tests: 66 failed, 67 passed. The failures are `Not implemented`, screen elements not found, and the sales manager still denied on `/pedidos/<id>/editar`. The new tests that pass are rules that already hold and must keep holding (the salesperson reaches `/pedidos/<id>/editar` under "Meus pedidos"; finance and the administrator are denied; the sales manager has no `/pedidos`) and the two tests generated for `get-orders.ts`. e2e (`playwright test e2e/new-order.spec.ts`, after installing Chromium): 14 failed, every one waiting for an element of the screen.

## 4. Green

- [x] 4.1 Implement the types, API functions, and query options of `orders`.
- [x] 4.2 Implement the screen components, `formatTime`, and `UsageBar`.
- [x] 4.3 Implement the routes `/pedidos/novo` and `/pedidos/:id/editar`, the role access, and the MSW handlers.
- [x] 4.4 Run the tests until they pass. 2026-12-02: typecheck and lint clean; `pnpm test` 60 files, 423 tests passed; `playwright test e2e/new-order.spec.ts` 14 passed (axe and no horizontal scroll at 390 px, both themes). This machine runs Node 26.13.1, whose experimental `localStorage` hides the jsdom one and breaks the existing theme tests (13 failures unrelated to this change); the unit tests ran with `NODE_OPTIONS=--no-experimental-webstorage`, which matches Node 22, the version the project requires. One test fix: the expected money texts use plain spaces, because Testing Library normalizes the page text but not the expected string.

## 5. Refactor

- [x] 5.1 Review names, duplication, and the components against `DESIGN.md`; run the tests again. 2026-12-02: the section titles use `useId` instead of fixed ids, and `ReactNode` is imported directly; the components use only shared pieces and semantic tokens. Typecheck and lint clean; `pnpm test` (with `NODE_OPTIONS=--no-experimental-webstorage`) 60 files, 423 tests passed.

## 6. Sprint 1 leftovers

- [x] 6.1 Close the open tasks of `add-customer-list-and-profile`, `add-sign-in-and-role-menu`, and `add-design-system` as the task says.
- [x] 6.2 With the developer's confirmation, archive the three changes and fill the index of `docs/changes/README.md`. 2026-12-02: confirmed by the developer; `openspec archive <id> --yes` moved the three changes to `openspec/changes/archive/2026-12-02-*` and created `openspec/specs/` (auth, customers, design-system, erp-sync). `add-sign-in-and-role-menu` went with task 1.2 open (questions 1 to 3 sent to the squad manager on 2026-12-02; questions 2 and 3 answered the same day, question 1 still waiting for the PM). Their summaries already existed; they now point to the archive and are `shipped`. The index lists the four changes.

## 7. Consolidation

- [x] 7.1 Fill "Files compared with the task" in the design.
- [x] 7.2 Write `docs/changes/add-new-order-screen.md` from `docs/templates/change.md`, citing the test of each checklist item, and evaluate whether an ADR is needed.
- [x] 7.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`, and record the results with the date. 2026-12-02, after merging `origin/develop` (PR #18, `update-design-tokens`) the source review, and the save-loop fix (the 9999 cap per line, the visual proposal check, the "Pronto quando" e2e path): `pnpm format:check`: passed. `pnpm verify`: passed; 61 test files and 429 tests, typecheck, lint (architecture included), `openspec validate --all --strict` 6/6, and the skills check. `pnpm test:coverage`: 429 tests passed; 97.42% statements, 93.41% branches, 96.49% functions, 97.38% lines. `pnpm test:e2e`: 63 passed, including the 15 of `e2e/new-order.spec.ts` (axe with no violations and no horizontal scroll at 390 px, both themes, and the 10-item order from the client profile found again after a reload). `pnpm build`: passed (Vite's chunk-size warning, not an error). The 9999 cap followed Red and Green: "marks a quantity above 9999, disables sending, and does not save" failed on `aria-invalid` before the change ("accepts 9999 as a line quantity" passed, guarding the limit), and the 54 tests of `src/features/orders` passed after it. The first run of the gates, before the review, had 60 files, 423 tests, and 62 e2e tests. The gates ran on this machine with `NODE_OPTIONS=--no-experimental-webstorage` (on `pnpm verify` and `pnpm test:coverage`): it has Node 26.13.1, whose experimental `localStorage` hides the jsdom one and breaks 13 theme tests that existed before this task (`src/shared/lib/theme.test.ts` and `src/shared/components/ui/__tests__/theme-switch.test.tsx`). `package.json` asks for Node >=22.12 and the CI runs Node 22, where the flag is not needed; the CI run is the clean evidence.

## 8. Review before merge (PR #20)

- [x] 8.1 Update the spec and the design with the review's findings and the PM's decisions of 2026-12-03: "Salvar rascunho e sair" does not leave with an invalid quantity (message under the button, focus on the first marked quantity) and leaves only after a successful save; "Enviar ao ERP" is disabled after a failed save and while a change waits to be saved; one save at a time, with only the latest change queued; the search rows labelled by product; the search is an autocomplete that does not page and asks to refine when the API finds more than it shows. The FRONT-05 and FRONT-06 hand-off notes are in `design.md` (the FRONT-06 note of the PR description named a `CreditPosition` schema that `orders` does not have: the schema is `orderCreditSchema`). Task 1.2 of the archived `add-sign-in-and-role-menu` now records that questions 2 and 3 were answered on 2026-12-02 and question 1 still waits for the PM.
- [x] 8.2 Red. 2026-12-03, `vitest run src/features/orders`: 13 failed, 50 passed. After labelling the search rows by product (the change every search helper depends on), 6 failed for the expected reasons: "searches after the pause and lists at most 8 products" and "asks to refine the search when the API finds more than the page" (no "Mostrando 8 de 10 produtos. Refine a busca para ver mais."), "sends one save at a time and then only the latest change" ("expected … to have a length of 1 but got 3": three `PUT`s in flight), "does not leave with an invalid quantity: says why and focuses the line" (the screen went to `/pedidos` with no `PUT`: `expected { path: '/pedidos', puts: [] } to deeply equal { path: '/pedidos/editar', puts: [] }`, the lost-product case of the review), and "disables sending while a change waits to be saved" and "disables sending after a failed save until it is saved" (`toBeDisabled()` failed). "saves a pending change before leaving and leaves only after the answer", "stays and shows the error when the save before leaving fails", and "does not ask to refine when every product found is shown" passed, guarding behavior that already held.
- [x] 8.3 Green. `vitest run src/features/orders`: 5 files, 63 tests passed.
- [x] 8.4 Gates, 2026-12-03, on Node 22.22.3 (no `NODE_OPTIONS` needed): `pnpm format:check`: passed. `pnpm verify`: passed; 61 test files and 437 tests, typecheck, lint (architecture included), `openspec validate --all --strict` 6/6, and the skills check. `pnpm test:coverage`: 437 tests passed; 97.86% statements, 94.24% branches, 96.55% functions, 97.83% lines. `pnpm test:e2e`: 63 passed. `pnpm build`: passed (Vite's chunk-size warning, not an error).
