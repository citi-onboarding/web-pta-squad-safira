---
change_id: add-contract-proposal-screen
date: 2026-12-11
status: in-progress
owners: [Luana Allatta Guerra]
tags: [triage, contracts, ia-04, us-020]
related_adrs: [ADR-003]
openspec_change: openspec/changes/add-contract-proposal-screen/
---

# Contract proposal review from the triage (IA-04, web)

## Objective

The sales manager registers a supply contract from its PDF without searching the whole document (US-020). The backend change `add-contract-proposal` returns the agent's proposal in `TriageResult.contrato`; this change shows it and lets the manager check and register it from the triage.

## Change made

- The triage reads `contrato` with a strict schema copied from the backend `TriageContract` (branch `feat/contractProposal`), instead of an opaque object.
- A `CONTRATO` triage shows, under "Proposta do agente: cadastrar o contrato {número}", the summary line of the prototype (client, term, notice period, renewal), the registry alerts with the server's text, the addendum note, and the computed-end note.
- "Conferir o cadastro" (GERENTE, triage waiting for confirmation, with a proposal) opens the existing `ContractReviewForm` beside the PDF. The triage maps its proposal to the form's values (`src/features/triage/lib/contract-proposal.ts`); the triage page in `src/app` composes the form through the `ContractReview` component prop, so neither feature imports the other.
- `ContractReviewForm` gains two optional props: `onDiscard` (the confirmed discard is handed back instead of opening `/contratos`) and `onSaved` (told once the server accepts the contract). The triage uses `onSaved` to invalidate its own query, because the portal keeps queries fresh for 60 seconds.
- Save refusals `DOCUMENTO_JA_CONFIRMADO` (409) and `DOCUMENTO_INVALIDO` (422) get their own messages.
- A `CONFIRMADO` contract triage says "Este documento já virou um contrato." with "Ver contratos".

## Resulting behavior

- The proposal's alerts appear in the server's order; the addendum and computed-end notes appear only when they apply. Both roles see them.
- The GERENTE chooses "Conferir o cadastro" and gets the form filled with number, client, dates as dd/mm/aaaa, notice period, lead time 30, renewal, payment term, minimum volume, addendum, and "Do contrato: …" under each field with an excerpt.
- Saving sends `POST /contratos` with `documentoId` (the triage id) and `arquivo`, opens the contract list, and the triage shows as confirmed when the manager comes back, even within a minute.
- "Descartar" in the form closes it after its confirmation, keeps the triage waiting, and returns the focus to "Conferir o cadastro". While the form is open, the triage's own "Descartar" is hidden.
- A VENDEDOR, a discarded or confirmed triage, or a triage without a proposal gets no "Conferir o cadastro".
- A proposal in another shape fails the read and the page offers to try again.

## Impact

- **API contract:** reads `TriageResult.contrato` strictly and sends `documentoId`. Against a backend without IA-04, `contrato` is `null` and the screen stays as before. Against IA-04, the shape is the published one.
- **Contracts feature:** two optional props; the contracts page uses the form as before.
- **Risk:** a backend that renames a proposal field fails the triage read instead of showing a wrong contract, as everywhere in the triage.
- No routes, environment, or build changes.

## Validations executed

- Red: `pnpm exec vitest run src/app/routes/triage-pages.test.tsx -t "contract proposal" src/features/triage/__tests__/contract-proposal.test.ts src/features/triage/__tests__/triage-api.test.ts` failed as expected: 10 page and schema tests, and the mapping file could not import `../lib/contract-proposal`. `pnpm exec vitest run src/features/contracts/__tests__/contract-review-form.test.tsx`: 3 of 39 failed (the two document refusals, `onDiscard`).
- Review fix, Red: "reads the triage again after saving, despite the portal's fresh data" did not find "Este documento já virou um contrato."; "tells the page that opened it once the contract is saved" got 0 calls.
- Green: `pnpm exec vitest run src/app/routes/triage-pages.test.tsx src/features/contracts/__tests__/contract-review-form.test.tsx`: 156 of 156. `pnpm typecheck` and `pnpm lint` pass.
- `openspec validate add-contract-proposal-screen --strict`: valid. `pnpm spec:validate`: 26 of 26.
- `pnpm format:check`: passes. `pnpm build`: passes. `pnpm skills:check`: passes.
- `pnpm verify`: 1619 of 1621; the 2 failures are timeouts in `customer-pages.test.tsx`, a file this change does not touch. `pnpm test:coverage`: 1620 of 1621, 1 in the same file. That file also fails intermittently on a clean `develop` (one failure in two runs on 11/12), and passes alone.
- `pnpm exec playwright test e2e/contract-proposal.spec.ts e2e/triage.spec.ts e2e/contracts.spec.ts`: 27 of 27, before the review fix. The new e2e was written after the Green code, so it has no failing run.
- `pnpm test:e2e`: 203 of 204. The failure is `design-system.spec.ts` "phone, dark theme › the sign-in screen and its error state", a screen this change does not touch; rerun alone, 2 of 2. It includes the new `e2e/contract-proposal.spec.ts` (4 viewport and theme runs with axe, and the manager flow).

## Related artifacts

- Proposal: `openspec/changes/add-contract-proposal-screen/proposal.md`
- Design: `openspec/changes/add-contract-proposal-screen/design.md`
- Specs: `openspec/changes/add-contract-proposal-screen/specs/triage/spec.md`, `openspec/changes/add-contract-proposal-screen/specs/contracts/spec.md`
- Tasks: `openspec/changes/add-contract-proposal-screen/tasks.md`
- ADRs: ADR-003 (API data shared by features). No new ADR: the composition through a component prop is local and reversible, and the feature boundary already decides it.
- Backend: change `add-contract-proposal` in `backend-pta-squad-safira` (branch `feat/contractProposal`, implementation PR #75).

## Usage

Open a `CONTRATO` triage as the GERENTE (`/triagem/:id`) and choose "Conferir o cadastro".

## Implementation notes

- The end rule "base + N months − 1 day" is provisional on the backend; the note asks the manager to check the end in the contract.
- The triage keeps showing the proposal for `DESCARTADO` and `CONFIRMADO` triages, read only.
