## 1. SDD

- [x] 1.1 Write the proposal, design, delta spec, and tasks.
- [ ] 1.2 Answer Q1 of the design and record the ERP total after the review in the spec, with scenarios.
- [ ] 1.3 Confirm Q2 to Q7 and adjust the spec.

## 2. Red

- [x] 2.1 Developer writes the tests of `lib/order-review.ts`: price comparison, complete and partial document total, removed items, adjusted sum.
- [x] 2.2 Developer writes the route tests in `triage-pages.test.tsx`: file removal, sum confirmed, undone and adjusted, ERP total, item alerts, tones, quantity reason, "1 rolo" and "2 rolos", prices, new agent note.
- [x] 2.3 Developer extends `e2e/triage.spec.ts`: sticky document, axe and no horizontal scrolling on desktop and 390 px.
- [x] 2.4 Run the tests and record the expected failures. Pause for confirmation.
  - Vitest on `order-review.test.ts` and `triage-pages.test.tsx`: 107 passed, 45 failed (41 new, the agent note, and 3 upload tests that already fail without this change, on Node 24). The e2e was not run.

## 3. Green

- [ ] 3.1 File removal, agent note, roll wording, and quantity reason.
- [ ] 3.2 Sum review, alert placement, and alert tones.
- [ ] 3.3 Price comparison and both totals.
- [ ] 3.4 Sticky document column.
- [ ] 3.5 Run the tests and typecheck. Pause for confirmation.

## 4. Refactor

- [ ] 4.1 Improve names and duplication without changing behavior, keeping the tests green.

## 5. Consolidation

- [ ] 5.1 Run format:check, verify, test:coverage, test:e2e, build, and `openspec validate --all --strict`. Record the results.
- [ ] 5.2 Write `docs/changes/adjust-triage-screen.md` and update the index.
