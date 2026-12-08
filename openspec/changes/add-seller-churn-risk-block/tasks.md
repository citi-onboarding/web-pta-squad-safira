## 1. SDD

- [x] 1.1 Read the E02 card (DocuData), PRD US-028 and RN-20, the S3T05 card, DESIGN.md and the change `add-churn-risk-screen`.
- [x] 1.2 Write the proposal, the `churn-risk` delta and the design, and validate the change in strict mode.

## 2. Red

- [x] 2.1 Developer writes the tests before the code: the block on `/clientes` for VENDEDOR (high band only, server order, calculation time, link to the profile and to "Ver todos", request without parameters), the contact states (deadline, late, recorded on this calculation, no "Marcar contato"), the states (loading, no high-band client, not calculated, failure and retry with the client list still shown), and no block nor request for GERENTE and FINANCEIRO. Use MSW only for HTTP.
- [x] 2.2 Add Playwright + axe checks for the block in both themes, at desktop and 390 px.
- [x] 2.3 Run the new tests and confirm they fail for the expected reason.

## 3. Green

- [x] 3.1 Add the default MSW answer "no calculation" for `GET /clientes-em-risco`.
- [x] 3.2 Add the block and its messages to `features/churn-risk`.
- [x] 3.3 Render it in the client list page for VENDEDOR only.
- [x] 3.4 Run the focused tests until they pass.

## 4. Refactor

- [x] 4.1 Review names, messages and component boundaries; run the focused tests again. Moved the salesperson's contact text to `seller-contact.tsx`, beside `contact-state.tsx`, and made `e2e/customers.spec.ts` answer "no calculation" for the risk list, so it checks only the client list.

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e` (verify 843 tests, e2e 124 passed).
- [x] 5.2 Take the screenshots (desktop and 390 px, light and dark) for the pull request.
- [x] 5.3 Write `docs/changes/add-seller-churn-risk-block.md` and evaluate an ADR (not needed: local and reversible).
- [ ] 5.4 Verify the block against the deployed backend after PR #53 reaches `develop`.
