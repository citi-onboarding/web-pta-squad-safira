## 1. SDD

- [x] 1.1 Read the S3T05 card, the prototype screen "Clientes em risco", DESIGN.md and the backend contract at `948f349` (and PR #53 for the contact rule).
- [x] 1.2 Write the proposal, the `churn-risk` spec, the `auth` and `customers` deltas and the design, and validate the change in strict mode.

## 2. Red

- [x] 2.1 Developer writes the tests before the code: schemas and API functions (list, contact, problem codes), the shared risk chip, the page (content per role, deadline and contact states, filters in the address, states, contact record and its answers), the menu, and the profile risk card. Use MSW only for HTTP.
- [x] 2.2 Add Playwright + axe tests for the page and the profile risk card, in both themes, at desktop and 390 px.
- [x] 2.3 Run the new tests and confirm they fail for the expected reason.

## 3. Green

- [x] 3.1 Add the shared risk chip and its DESIGN.md row.
- [x] 3.2 Add `features/churn-risk`: schemas, `getChurnRiskList`, `recordChurnRiskContact`, query options, the list, the filters and the contact dialog.
- [x] 3.3 Add the route, the menu entries and the page in `src/app`.
- [x] 3.4 Add `risco` to the profile schema and fill the profile risk card.
- [x] 3.5 Run the focused tests until they pass.

## 4. Refactor

- [x] 4.1 Review names, messages, query keys and component boundaries; run the focused tests again. Renamed the filter type to `ChurnRiskListFilters` (it collided with the filter component), moved the notice choice into the messages, and read API date-times with `apiTimestamp`.

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (817 tests), `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e` (120 passed).
- [x] 5.2 Take the screenshots (desktop and 390 px, light and dark) for the pull request.
- [x] 5.3 Write `docs/changes/add-churn-risk-screen.md` and evaluate an ADR (not needed: local and reversible).
- [ ] 5.4 Verify the page against the deployed backend after PR #53 reaches `develop`.
