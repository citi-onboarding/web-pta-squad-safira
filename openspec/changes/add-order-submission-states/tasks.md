# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `orders` and `customers` deltas, and the design from the FRONT-05 card and the contract of BACK-08 part 1 (PR #37).
- [x] 1.2 Run `pnpm spec:validate` and record the result with the date. 2026-12-03: 8 passed, 0 failed.

## 2. Red

- [ ] 2.1 Developer writes unit tests with MSW for every scenario of `specs/orders/spec.md` and `specs/customers/spec.md`: the nine answers of the submission (including `JA_ENVIADO`), the failure without a code, the time limit, the price dialog, the polling and the 3 minutes, the locked items (counting that no `PUT` is sent while sending or after a send error), the order page, the role access, and the unbilled orders line.
- [ ] 2.2 Developer adds the MSW handler for `/pedidos/:id/enviar` and writes `e2e/order-submission.spec.ts`: the happy path ending on the order page with the ERP number, and the send error with "Tentar de novo"; desktop and 390 px, axe.
- [ ] 2.3 Run the tests and confirm that they fail for the expected reason; record the result.

## 3. Green

- [ ] 3.1 Implement the submission schemas, `api/submit-order.ts`, and the polling query options.
- [ ] 3.2 Implement the send button, the outcome messages, the price dialog, and the locked items in the order screen.
- [ ] 3.3 Implement `/pedidos/:id`, its role access, and the unbilled orders line in the profile and the order box.
- [ ] 3.4 Run the tests until they pass; record the result.

## 4. Refactor

- [ ] 4.1 Review names, duplication, and the components against `DESIGN.md`; run the tests again.

## 5. Consolidation

- [ ] 5.1 Write `docs/changes/add-order-submission-states.md` from `docs/templates/change.md`, citing the test of each checklist item, and evaluate whether an ADR is needed.
- [ ] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`, and record the results with the date.
- [ ] 5.3 Send a real order with the local back end once BACK-08 part 2 is merged, or record that it is pending.
