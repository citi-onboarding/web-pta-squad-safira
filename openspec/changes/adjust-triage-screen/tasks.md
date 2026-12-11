## 1. SDD

- [x] 1.1 Write the proposal, design, delta spec, and tasks.
- [x] 1.2 Answer Q1 of the design and record the ERP total after the review in the spec, with scenarios.
  - Decidido pela task; pode ser revisto pela PM. Q1: show `pedido.totalErpCentavos` as the server sends it.
- [x] 1.3 Confirm Q2 to Q7 and adjust the spec.
  - Decidido pela task; pode ser revisto pela PM. Q2 to Q7 stand as written in the spec.

## 2. Red

- [x] 2.1 Developer writes the tests of `lib/order-review.ts`: price comparison, complete and partial document total, removed items, adjusted sum.
- [x] 2.2 Developer writes the route tests in `triage-pages.test.tsx`: file removal, sum confirmed, undone and adjusted, ERP total, item alerts, tones, quantity reason, "1 rolo" and "2 rolos", prices, new agent note.
- [x] 2.3 Developer extends `e2e/triage.spec.ts`: sticky document, axe and no horizontal scrolling on desktop and 390 px.
- [x] 2.4 Run the tests and record the expected failures. Pause for confirmation.
  - Vitest on `order-review.test.ts` and `triage-pages.test.tsx`: 107 passed, 45 failed (41 new, the agent note, and 3 upload tests that already fail without this change, on Node 24). The e2e was not run.

## 3. Green

- [x] 3.1 File removal, agent note, roll wording, and quantity reason.
- [x] 3.2 Sum review, alert placement, and alert tones.
- [x] 3.3 Price comparison and both totals.
- [x] 3.4 Sticky document column.
- [x] 3.5 Run the tests and typecheck. Pause for confirmation.
  - Vitest on `src/features/triage` and `triage-pages.test.tsx`: 185 passed, 4 failed (upload tests that already fail on Node 24: 3 in the route, 1 in `triage-api.test.ts`). Typecheck passed. The e2e was not run, so 3.4 is not verified in a browser.

## 4. Refactor

- [x] 4.1 Improve names and duplication without changing behavior, keeping the tests green.
  - Same result as 3.5: 185 passed, 4 failed (the known upload tests on Node 24). Typecheck and ESLint on the feature passed.

## 5. Review fixes

- [x] 5.1 Write the failing tests for equivalent units and keyboard focus.
  - 18 failed, 189 passed. The focus after "Confirmo a soma" and "Desfazer" already held.
- [x] 5.2 Equivalent units, focus, secondary buttons, and viewer size.
  - Node 22: Vitest on the triage feature and its routes, 207 passed. Typecheck and ESLint passed. `e2e/triage.spec.ts`, 13 passed.
- [x] 5.3 Leave merged document lines out of the document-price total (test first). Per-line prices are a back-end follow-up.

## 6. Consolidation

- [x] 6.1 Run format:check, verify, test:coverage, test:e2e, build, and `openspec validate --all --strict`. Record the results.
  - Node 22, after merging `develop` at `7b7e4ce`: `format:check`, `verify` (1507/1507 tests, OpenSpec 20/20), `test:coverage`, and `build` passed. Full e2e: 186/187; the failure in `e2e/churn-risk.spec.ts:390` also happens on `develop`.
- [x] 6.2 Write `docs/changes/adjust-triage-screen.md` and update the index.
