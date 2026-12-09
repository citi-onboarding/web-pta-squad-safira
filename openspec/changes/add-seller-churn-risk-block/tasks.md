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

## 6. Question 20 (DistriLux answer of 08/12)

- [x] 6.1 Update the delta: "Registrar contato" in the block, "Contato em DD/MM/AAAA: <resultado>" after recording, 2 business days.
- [x] 6.2 Red: recording from the block (body, text in place of the deadline, focus, banner), the two 409, the contact without result; e2e with axe on the dialog.
- [x] 6.3 Green: the block uses `useContactRecording` and `RecordContactButton` of `add-churn-risk-screen`.
- [x] 6.4 Rewrite `docs/changes/add-seller-churn-risk-block.md` with `docs/templates/change.md`.

## 7. PM review of 09/12 (third round)

- [x] 7.1 SDD: update the delta (no block without a high-band client, except while it shows the message of a contact refused in it), the proposal and the design (the compact contact state shared with the page); validate in strict mode.
- [x] 7.2 Red: developer writes the tests first: no block with only medium-band clients, the block kept with the refusal message when the list read again has no high-band client, the compact contact state; e2e updated. Confirm they fail for the expected reason.
- [x] 7.3 Green: the block returns nothing without high-band clients unless it has a message; it uses `ContactState` compact and `ContactRecording`; remove `SELLER_NOBODY_AT_HIGH_RISK`.
- [ ] 7.4 Run the gates and update `docs/changes/add-seller-churn-risk-block.md`. Open for the same reason as task 7.6 of `add-churn-risk-screen`: `pnpm test:coverage` has 3 pre-existing failures of the client search, fixed in a separate pull request.
