# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `orders` spec, and the design, with the decisions of the task and the developer's answers of 2026-12-01 (send-button reasons, save errors, orders that no longer accept changes).
- [x] 1.2 Run `pnpm spec:validate`. 2026-12-01: 4 passed, 0 failed.

## 2. Setup

- [ ] 2.1 Run `pnpm gen:feature orders`; keep `types/orders.ts` and `queries/orders-query.ts`, keep `api/get-orders.ts` for FRONT-06, and delete `components/orders-card.tsx` and its test.

## 3. Red

- [ ] 3.1 Developer writes unit tests with MSW for every scenario of `specs/orders/spec.md`, for the API functions and query options, for `formatTime` and `UsageBar`, and for the role access of the three roles that create or read orders.
- [ ] 3.2 Developer updates `src/app/routes/customer-pages.test.tsx`: "+ Novo pedido" now opens the draft and lands on `/pedidos/<id>/editar`.
- [ ] 3.3 Developer writes `e2e/new-order.spec.ts`: desktop and 390 px, light and dark theme, axe, no horizontal scroll at 390 px.
- [ ] 3.4 Run the tests and confirm that they fail for the expected reason. Record the date and the result here.

## 4. Green

- [ ] 4.1 Implement the types, API functions, and query options of `orders`.
- [ ] 4.2 Implement the screen components, `formatTime`, and `UsageBar`.
- [ ] 4.3 Implement the routes `/pedidos/novo` and `/pedidos/:id/editar`, the role access, and the MSW handlers.
- [ ] 4.4 Run the tests until they pass. Record the date and the result here.

## 5. Refactor

- [ ] 5.1 Review names, duplication, and the components against `DESIGN.md`; run the tests again. Record the date and the result here.

## 6. Sprint 1 leftovers

- [ ] 6.1 Close the open tasks of `add-customer-list-and-profile`, `add-sign-in-and-role-menu`, and `add-design-system` as the task says.
- [ ] 6.2 With the developer's confirmation, archive the three changes and fill the index of `docs/changes/README.md`.

## 7. Consolidation

- [ ] 7.1 Fill "Files compared with the task" in the design.
- [ ] 7.2 Write `docs/changes/add-new-order-screen.md` from `docs/templates/change.md`, citing the test of each checklist item, and evaluate whether an ADR is needed.
- [ ] 7.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`, and record the results with the date.
