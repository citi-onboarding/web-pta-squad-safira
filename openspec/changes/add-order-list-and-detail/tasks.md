# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `orders` and `customers` deltas, and the design from the FRONT-06 card and the contract of BACK-10 (PR #41).
- [x] 1.2 Run `pnpm spec:validate` and record the result with the date. 2026-12-04: 9 passed, 0 failed.

## 2. Red: order list (first pull request)

- [x] 2.1 Developer copies `orderListItemSchema` and `orderListPageSchema` from PR #41 and adds the MSW handler for `GET /pedidos` (filters by `busca` and `status`, pages of 25, 400 for unknown parameters).
- [x] 2.2 Developer writes unit tests with MSW for every scenario of "Order list", "Order list filters", "Order list in pages of 25", and "Order list states", checking the query parameters sent.
- [x] 2.3 Developer writes `e2e/orders.spec.ts` for the list: filter by status, open an order; desktop and 390 px, axe.
- [x] 2.4 Run the tests and confirm that they fail for the expected reason; record the result. 2026-12-04, Node 22.23: typecheck and lint pass with `Not implemented` skeletons (`getOrders`, `parseOrderListAddress`, `orderListAddress`, `OrderList`, `OrderFilters`) and the contract types (`orderListItemSchema`, `orderListPageSchema`, commit `d29cc19` of PR #41). `pnpm exec vitest run`: 49 failed, 608 passed. The failures are `Not implemented` and the list, the filters, the texts, and the pagination not found on `/pedidos`, which is still the placeholder. The query key test passes: the query options only pass the filters on. `playwright test e2e/orders.spec.ts`: 4 failed, the orders and the status filter not found. The scenario "Coming back from an order" is covered here with the browser back button; "← Voltar" belongs to the order page (task 4.1).

## 3. Green: order list

- [x] 3.1 Implement `api/get-orders.ts`, the list query options, `order-filters.tsx`, `order-list.tsx` (with `showSeller` hidden by default), and `/pedidos`.
- [x] 3.2 Run the tests until they pass; record the result. 2026-12-04, Node 22.23: typecheck, lint, and `prettier --check` clean; `pnpm exec vitest run` 71 files, 657 tests passed; `playwright test` 87 passed, including the 4 of `e2e/orders.spec.ts` (axe with no violations and no horizontal scroll, desktop and 390 px). The row test clicks the client's name with `force`, because the order number's link covers the row on purpose and Playwright reports it as intercepting the click. `pnpm spec:validate` 9 passed.
- [x] 3.3 Refactor: names, duplication, and `DESIGN.md`; run the tests again. 2026-12-04: the unused `ORDERS_PER_PAGE` left the list (the page size comes from the API, always 25). Against `DESIGN.md`: only shared components and semantic tokens, statuses only by chips or their shared labels, red only on the send error and refused chips, figures with tabular numbers, cards at 390 px. Typecheck and lint clean; `pnpm exec vitest run` 71 files, 657 tests passed.
- [ ] 3.4 Run `pnpm format:check`, `pnpm verify`, `pnpm test:e2e`, and `pnpm build`; compare the schemas with PR #41; run `citi-review-change` and `/code-review`; open the first pull request.

## 4. Red: order page and client profile (second pull request)

- [ ] 4.1 Developer writes unit tests with MSW for every scenario of "Order page", "Order items", "Order status history", and the `customers` delta, including each banner by status.
- [ ] 4.2 Developer adds the MSW handler for `GET /pedidos?clienteId=` once PR #41 publishes it, and extends `e2e/orders.spec.ts`: the order page with ERP number and history, and the orders on the profile of C9001; desktop and 390 px, axe.
- [ ] 4.3 Run the tests and confirm that they fail for the expected reason; record the result.

## 5. Green and Refactor: order page and client profile

- [ ] 5.0 Compare the order schemas with PR #41 before the pull request and record the commit.
- [ ] 5.1 Implement `order-detail.tsx` (back link, line, banners, items), `status-history.tsx`, and `order-page.tsx`.
- [ ] 5.2 Implement `api/get-customer-orders.ts`, its schema, and the block in `customer-detail.tsx`.
- [ ] 5.3 Run the tests until they pass; refactor against `DESIGN.md`; run them again; record the results.

## 6. Consolidation

- [ ] 6.1 Write `docs/changes/add-order-list-and-detail.md` from `docs/templates/change.md`, citing the test of each checklist item, and evaluate whether an ADR is needed.
- [ ] 6.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`, and record the results with the date.
- [ ] 6.3 Check "Pronto quando" with the local back end once the BACK-10 route is merged (Patrícia filters by status, opens a sent order with its ERP number and history; the profile of C9001 shows its orders), or record that it is pending.
- [ ] 6.4 Run `citi-review-change` and `/code-review` once each, fix the confirmed findings (spec, failing test, code), and run the gates again.
