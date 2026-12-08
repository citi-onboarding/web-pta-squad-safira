---
change_id: add-seller-churn-risk-block
date: 2026-12-07
status: in-progress
owners: [Gabriel]
tags: [front-end, churn-risk, customers]
related_adrs: []
openspec_change: openspec/changes/add-seller-churn-risk-block/
---

# High-risk clients on the salesperson's initial page (E02, US-028)

## Objective

Let the salesperson see, as soon as they open the portal, the clients of their own portfolio at high risk of no longer buying, with the main reason, so they call first (US-028, RN-08, RN-20).

## Change made

New `SellerChurnRiskBlock` in `src/features/churn-risk`, rendered by the client list page (`/clientes`) only for VENDEDOR. It reads `GET /clientes-em-risco` without parameters through the S3T05 query options (same cache key as the salesperson's "Clientes em risco" page) and keeps only the high band. `SellerContact` shows the contact state without any action. The MSW defaults answer "no calculation" for the risk list.

## Resulting behavior

- VENDEDOR: a "Clientes em risco" card between the heading and the search, with "Calculado em DD/MM/AAAA HH:mm", each high-risk client (link to the profile, main reason, contact state) in the server's order, and "Ver todos os clientes em risco".
- Contact state: "Contato registrado em … por …" for a contact recorded on this calculation; otherwise "Contato atrasado"; otherwise "Contato até DD/MM/AAAA". No "Marcar contato".
- "Nenhum cliente da sua carteira em risco alto." when the calculation has no high-band client; no card before the first calculation; loading text; failure text with "Tentar de novo" while the client list keeps working.
- GERENTE and FINANCEIRO: `/clientes` unchanged, with no request for risks.

## Impact

No contract change; consumes `ChurnRiskList` of backend `948f349`. Depends on `add-churn-risk-screen` (web branch `feat/churnRiskScreen`), which must merge first. Until backend PR #53 is deployed, a real backend answers 404 for the list and the card shows its failure text.

## Validations executed

On 2026-12-07, on `b32a16d`:

- Red (`0a7c412`): 15 of the 17 new page tests failed because the block did not exist (the 2 passing ones check that GERENTE and FINANCEIRO see no block); the 4 new e2e tests failed for the same reason.
- `pnpm format:check`: passed.
- `pnpm verify` (typecheck, lint, 843 Vitest tests, `openspec validate --all --strict` 13/13, skills check): passed.
- `pnpm test:coverage`: passed (98.53% statements).
- `pnpm build`: passed.
- `pnpm test:e2e`: 124 passed, including the block in both themes at desktop and 390 px with axe.

## Result

Ready for review. Pending: check the card against the backend after PR #53 reaches `develop` (task 5.4).

## Links

- OpenSpec change: `openspec/changes/add-seller-churn-risk-block/`
- Depends on: `openspec/changes/add-churn-risk-screen/`
- ADR: not needed (local and reversible).
