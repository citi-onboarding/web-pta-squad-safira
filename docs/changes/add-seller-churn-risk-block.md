---
change_id: add-seller-churn-risk-block
date: 2026-12-09
status: in-progress
owners: [Gabriel, Safira]
tags: [front-end, churn-risk, customers]
related_adrs: []
openspec_change: openspec/changes/add-seller-churn-risk-block/
---

# High-risk clients on the salesperson's initial page (E02, US-028)

## Objective

Let the salesperson see, as soon as they open the portal, the clients of their own portfolio at high risk of no longer buying, with the main reason and the contact deadline, and record the contact attempt there (US-028, RN-08, RN-20; DistriLux answer to question 20, 08/12/2026).

## Change made

New `SellerChurnRiskBlock` in `src/features/churn-risk`, rendered by the client list page (`/clientes`) only for VENDEDOR. It reads `GET /clientes-em-risco` without parameters through the S3T05 query options (same cache key as the salesperson's "Clientes em risco" page and the client profile) and keeps only the high band. `ContactState` in its `compact` variant shows the contact state and "Registrar contato"; `useContactRecording` and `ContactRecording`, shared with the page of `add-churn-risk-screen`, record the attempt with `{ resultado, proximaAcao }` (backend PR #62). The MSW defaults answer "no calculation" for the risk list.

## Resulting behavior

- VENDEDOR: a "Clientes em risco" card between the heading and the search, with "Calculado em DD/MM/AAAA HH:mm", each high-risk client (link to the profile, main reason, contact state, "Registrar contato") in the server's order, and "Ver todos os clientes em risco".
- Contact state: "Contato até DD/MM/AAAA" (2 business days) or the chip "Contato atrasado"; once recorded on this calculation, "Contato em DD/MM/AAAA: {resultado}" in place of the deadline (only "Contato em DD/MM/AAAA" for contacts recorded before question 20).
- "Registrar contato" opens the page's dialog ("Resultado", "Próxima ação"); after recording, the focus goes to the new contact text and the card shows "Contato com {empresa} registrado."; the 409 answers show "O contato deste cliente já foi registrado." or "O risco foi recalculado. Atualize a lista." and read the list again.
- No card when the calculation has no high-band client (PM review of 09/12/2026) nor before the first calculation, except while the card shows the message of a contact refused in it; loading text; failure text with "Tentar de novo" while the client list keeps working.
- GERENTE and FINANCEIRO: `/clientes` unchanged, with no request for risks.

## Impact

Consumes `ChurnRiskList` and `RecordChurnRiskContact` of the backend (`948f349`, `94ac0d0`), both in `develop`. Ships in the same pull request as `add-churn-risk-screen` (web #33), which merged #34 into its branch.

## Validations executed

On 2026-12-07, on `b32a16d` (first version): `pnpm verify` 843 tests, `pnpm test:e2e` 124 passed.

On 2026-12-09, with question 20: the results are those of `docs/changes/add-churn-risk-screen.md` (same branch and run): `pnpm format:check`, `pnpm verify` (1071 tests, 16/16 changes in strict mode), `pnpm build` and `pnpm test:e2e` (150 passed, 4 of them recording from the block in both themes at desktop and 390 px with axe) passed.

On 2026-12-09, PM review of 09/12 (third round): the results are those of `docs/changes/add-churn-risk-screen.md` (same branch and run): `pnpm format:check`, `pnpm verify` (1106 tests, 16/16), `pnpm build` and `pnpm test:e2e` (153 passed, with the block hidden without a high-risk client) passed; `pnpm test:coverage` does not pass because of 3 pre-existing failures of the client search, fixed in a separate pull request.

## Related artifacts

- Proposal: `openspec/changes/add-seller-churn-risk-block/proposal.md`
- Specs: `openspec/changes/add-seller-churn-risk-block/specs/churn-risk/spec.md`
- Design: `openspec/changes/add-seller-churn-risk-block/design.md`
- Tasks: `openspec/changes/add-seller-churn-risk-block/tasks.md`
- Depends on: `openspec/changes/add-churn-risk-screen/`
- ADR: Not applicable (local and reversible).

## Usage

Sign in as a salesperson: the block is on the initial page, `/clientes`.

## Implementation notes

- The block hides when no calculation exists and when the calculation has no high-band client (PM decision of 09/12/2026); a refused contact keeps it while its message is shown.
- "Cliente perdido" is how the salesperson marks a lost client (question 18); the backend acts on it.
