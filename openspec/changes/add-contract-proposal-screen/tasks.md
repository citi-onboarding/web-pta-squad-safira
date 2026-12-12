## 1. SDD

- [x] 1.1 Read IA-04 (S3T16, US-020), the backend change `add-contract-proposal` and its `TriageContract`, the S3T09 handoff, and the `add-triage-screen` and `add-contracts-screen` changes. Write the proposal, the design, and the `triage` and `contracts` deltas.
- [x] 1.2 Run `openspec validate add-contract-proposal-screen --strict`: valid.

## 2. Red

- [x] 2.1 Developer writes the tests first: the strict proposal schema and the mapping to the form values; the proposal section (alerts in order, addendum note, computed end note, plain proposal, unknown field); "Conferir o cadastro" (filled form, save with `documentoId` and `arquivo`, close with focus back, salesperson, not waiting); the confirmed contract banner; the form's two document refusals and `onDiscard`; the e2e with axe for the contract review from the triage.
- [x] 2.2 Run them and record the expected failures. Page and schema: 10 tests fail (no alerts, no "Conferir o cadastro", the opaque `contrato` accepts an unknown field, no "Este documento já virou um contrato."); the mapping test cannot import `../lib/contract-proposal`. Form: 3 of 39 fail (the two document refusals and `onDiscard`). The e2e was written after Green, so it has no failing run.

## 3. Green

- [x] 3.1 Add the strict `contrato` schema, the mapping, the proposal section, "Conferir o cadastro" with the component prop composed in the triage page, the confirmed contract banner, `onDiscard`, and the two refusals.
- [x] 3.2 Run the Red tests, typecheck, and lint, and record the results. The first save test answered `{}` to `POST /contratos`, which the strict read refuses; it now answers a contract. A render prop called during render broke `react-hooks/refs`; it became the `ContractReview` component prop. Then triage and contracts tests 346 of 346 alone (load timeouts in untouched upload and preview tests, also on develop), typecheck and lint pass. E2E contract proposal, triage, contracts: 27 of 27.

## 4. Refactor

- [x] 4.1 Improve without changing behavior; rerun the affected tests. Nothing worth changing after the component prop move made in Green.

## 5. Consolidation

- [x] 5.1 Review with `/citi-review-change` and `/citi-code-review`, and fix the findings with tests.
  - Fixed: the portal keeps queries fresh for 60 seconds, so a manager coming back to the triage within a minute of saving would see it waiting and could send the document again. Spec first: the scenario "Back to the triage after saving" and the requirement "Tell the opening page about the save". Red: the page did not show "Este documento já virou um contrato." and `onSaved` got 0 calls. Green: the form calls `onSaved`, and the triage invalidates its own query. 156 of 156; typecheck and lint pass.
  - Fixed: the button is "Conferir o cadastro", the name of the S3T11 handoff and of the task. Spec first; Red: 5 page tests did not find the button; Green: triage pages 116 of 116, `e2e/contract-proposal.spec.ts` 5 of 5.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`, and record the results. See `docs/changes/add-contract-proposal-screen.md`.
- [x] 5.3 Write `docs/changes/add-contract-proposal-screen.md` and evaluate an ADR. Written. ADR not needed: ADR-003 and the feature boundary already cover the composition in `src/app`.
