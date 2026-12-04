# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `orders` and `customers` deltas, and the design from the FRONT-06 card and the contract of BACK-10 (PR #41).
- [x] 1.2 Run `pnpm spec:validate` and record the result with the date. 2026-12-04: 9 passed, 0 failed.

## 2. Red: order list (first pull request)

- [x] 2.1 Developer copies `orderListItemSchema` and `orderListPageSchema` from PR #41 and adds the default MSW handler for `GET /pedidos` (an empty page of 25); each test answers the filters and pages it needs, and `get-orders.test.ts` checks that no parameter besides `busca`, `status`, and `pagina` is sent.
- [x] 2.2 Developer writes unit tests with MSW for every scenario of "Order list", "Order list filters", "Order list in pages of 25", and "Order list states", checking the query parameters sent.
- [x] 2.3 Developer writes `e2e/orders.spec.ts` for the list: filter by status, open an order; desktop and 390 px, axe.
- [x] 2.4 Run the tests and confirm that they fail for the expected reason; record the result. 2026-12-04, Node 22.23: typecheck and lint pass with `Not implemented` skeletons (`getOrders`, `parseOrderListAddress`, `orderListAddress`, `OrderList`, `OrderFilters`) and the contract types (`orderListItemSchema`, `orderListPageSchema`, commit `d29cc19` of PR #41). `pnpm exec vitest run`: 49 failed, 608 passed. The failures are `Not implemented` and the list, the filters, the texts, and the pagination not found on `/pedidos`, which is still the placeholder. The query key test passes: the query options only pass the filters on. `playwright test e2e/orders.spec.ts`: 4 failed, the orders and the status filter not found. The scenario "Coming back from an order" is covered here with the browser back button; "← Voltar" belongs to the order page (task 4.1).

## 3. Green: order list

- [x] 3.1 Implement `api/get-orders.ts`, the list query options, `order-filters.tsx`, `order-list.tsx` (with `showSeller` hidden by default), and `/pedidos`.
- [x] 3.2 Run the tests until they pass; record the result. 2026-12-04, Node 22.23: typecheck, lint, and `prettier --check` clean; `pnpm exec vitest run` 71 files, 657 tests passed; `playwright test` 87 passed, including the 4 of `e2e/orders.spec.ts` (axe with no violations and no horizontal scroll, desktop and 390 px). The row test clicks the client's name with `force`, because the order number's link covers the row on purpose and Playwright reports it as intercepting the click. `pnpm spec:validate` 9 passed.
- [x] 3.3 Refactor: names, duplication, and `DESIGN.md`; run the tests again. 2026-12-04: the unused `ORDERS_PER_PAGE` left the list (the page size comes from the API, always 25). Against `DESIGN.md`: only shared components and semantic tokens, statuses only by chips or their shared labels, red only on the send error and refused chips, figures with tabular numbers, cards at 390 px. Typecheck and lint clean; `pnpm exec vitest run` 71 files, 657 tests passed.
- [x] 3.4 Review findings (`citi-review-change` and `/code-review`, Claude Code, 2026-12-04): spec and design first, then failing tests, then the code. Confirmed and fixed: the list kept 60 s in cache showed a sent order as a draft; the list left the screen on a page change and the focus was lost; a key typed while the address changed was overwritten; a `criadoEm` with more than milliseconds broke the page; each pause in the typing added a history entry; a page after the last with no order kept the address; a term changed only by spaces went back to page 1 and asked again, and the address kept the spaces; a page above 10000 reached the API as `1e+20`. Red, Node 22.23: 10 failed, 189 passed (`src/features/orders` and the route tests), each for the reason above. The retry showing "Carregando pedidos…" already passed and stays as a test. Green: the list query is read again whenever it is shown (`staleTime: 0`) and keeps the previous page while another page of the same filters loads (`placeholderData`), so the focus moves to "Página <n> de <total>."; the field follows the address only when nothing typed is waiting; the date column uses `formatDay` (new in `format-date-time.ts`) with `Date.parse`; a typed term replaces the address and a term equal but for spaces changes nothing; the address keeps the term trimmed; a page above 10000 reads as 10000; a page after the last with no order goes to page 1. 2026-12-04, Node 22.23: typecheck, lint, and `prettier --check` clean; `pnpm exec vitest run` 71 files, 669 tests passed (a run under load failed once on `order-submission.test.tsx` "stays where the person went when the send finishes after they left", from FRONT-05, unrelated to the list; it passed alone 3 times and in the next 2 full runs); `pnpm test:coverage` 98.42% statements, 94.28% branches, 98.06% functions, 98.39% lines; `playwright test` 87 passed; `pnpm build` passed; `pnpm spec:validate` 9 passed. Not changed: the link over the row (trade-off recorded in the design, checked on Safari by hand), the `showSeller` test (a contract with FRONT-17, recorded in the design), and the type-only import between the status chip and its labels (no cycle at runtime).
- [x] 3.6 Follow PR #41 at commit `f3a0bcd`: the client filter goes to the API as `cliente` (no longer `busca`) and each item carries `criadoPor`. Spec and design first, then Red (`get-orders` and the route tests asking with `cliente`), then Green. Red, 2026-12-04, Node 22.23: typecheck and lint pass with `criadoPor` in `orderListItemSchema` and the test data; 5 failed, 255 passed (`src/features/orders` and the route tests), all asking the API with `busca` where the contract now expects `cliente`. Green: `getOrders` sends the term as `cliente`; the page address keeps `busca`.
- [x] 3.5 Run `pnpm format:check`, `pnpm verify`, `pnpm test:e2e`, and `pnpm build`; compare the schemas with PR #41; run `citi-review-change` and `/code-review`; open the first pull request. 2026-12-04, Node 22.23, after tasks 3.4 and 3.6: `pnpm format:check` passed; typecheck and lint clean; `pnpm test:coverage` 71 files, 669 tests passed, 98.42% statements, 94.28% branches, 98.06% functions, 98.39% lines; `pnpm spec:validate` 9 passed; skills check passed; `pnpm build` passed (Vite's chunk-size warning); `pnpm test:e2e` 87 passed. Schemas compared with PR #41 at commit `f3a0bcd` (task 3.6). The pull request targets `develop` and carries FRONT-05 (#21) until it is merged.

## 4. Red: order page and client profile (second pull request)

- [ ] 4.1 Developer writes unit tests with MSW for every scenario of "Order page", "Order items", "Order status history", and the `customers` delta, including each banner by status.
- [ ] 4.2 Developer adds the MSW handler for `GET /pedidos?clienteId=` (published in PR #41, commit `e244b39`), and extends `e2e/orders.spec.ts`: the order page with ERP number and history, and the orders on the profile of C9001; desktop and 390 px, axe.
- [ ] 4.3 Run the tests and confirm that they fail for the expected reason; record the result.

## 5. Green and Refactor: order page and client profile

- [ ] 5.0 Compare the order schemas with PR #41 before the pull request and record the commit.
- [ ] 5.1 Implement `order-detail.tsx` (back link, line, banners, items), `status-history.tsx`, and `order-page.tsx`.
- [ ] 5.2 Implement `api/get-customer-orders.ts`, its schema, and the block in `customer-detail.tsx`.
- [ ] 5.3 Run the tests until they pass; refactor against `DESIGN.md`; run them again; record the results.

## 6. Consolidation

- [ ] 6.1 Write `docs/changes/add-order-list-and-detail.md` from `docs/templates/change.md`, citing the test of each checklist item, and evaluate whether an ADR is needed.
- [ ] 6.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`, and record the results with the date.
- [ ] 6.3 Check "Pronto quando" with the local back end once the BACK-10 route is merged (Patrícia filters by status, opens a sent order with its ERP number and history; the profile of C9001 shows its orders), or record that it is pending. Also open the list on Safari (iPhone) and check that a click on a row opens the order.
- [ ] 6.4 Run `citi-review-change` and `/code-review` once each, fix the confirmed findings (spec, failing test, code), and run the gates again.
