---
change_id: add-churn-risk-screen
date: 2026-12-07
status: in-progress
owners: [Gabriel]
tags: [front-end, churn-risk, customers, permissions]
related_adrs: []
openspec_change: openspec/changes/add-churn-risk-screen/
---

# Clients at risk (FRONT-10, S3T05)

## Objective

Show the sales manager, finance and each salesperson the clients at high and medium churn risk of the latest weekly calculation, let the manager record that the salesperson already called, and show the risk in the client profile (US-027, US-004, RN-08, RN-18, RN-20).

## Change made

New feature `src/features/churn-risk` reads `GET /clientes-em-risco` and posts `POST /clientes-em-risco/{riscoId}/contato`, both validated with Zod against the S3T05 contract (backend PR #48, `948f349`). The page `/clientes-em-risco` lives in `src/app/routes` and keeps the salesperson and segment filters in the address. A recorded contact replaces the item in every cached list; a refusal (409 or 404) invalidates the lists. The shared `RiskChip` draws the bands and the late contact without green, yellow or red. The customer profile schema gains `risco`, and the profile card shows it.

## Resulting behavior

- GERENTE, FINANCEIRO and VENDEDOR see "Clientes em risco" in the menu; ADMINISTRADOR gets the access-denied page.
- The page shows the calculation time, the count, and per client: link to the profile, ERP code, salesperson (all-portfolio roles), band, main reason, last purchase ("Sem compras" when none), 12-month revenue, and the contact state.
- High risk shows "Prazo: DD/MM/AAAA" and, when late, "Contato atrasado"; medium risk shows "Sem prazo". A contact recorded on the current calculation replaces the deadline with "Contato registrado em … por …"; an older contact shows "Último contato em … por …" and keeps "Marcar contato".
- Only GERENTE sees "Marcar contato", confirmed in a dialog. Refusals are explained and the list is read again; any other failure keeps the dialog open with an error.
- Loading, failure with retry, "not calculated yet", nobody at risk, and nobody with the filters each have their own message.
- At 390 px each client is a card; both themes pass axe.

## Impact

Consumes the S3T05 contract without changing it. Until backend PR #53 is deployed, the profile answers `risco: null` (the card keeps its old text) and the list route does not exist, so the page shows its load error against a real backend. "Menu by role" is also modified by `add-all-orders-for-managers`: archive that change first.

## Validations executed

On 2026-12-07, on `94e684d`:

- Red (`c24a4c7`): the focused files had 54 failing and 93 passing tests; the new e2e spec did not build.
- `pnpm format:check`: passed.
- `pnpm verify` (typecheck, lint, 820 Vitest tests, `openspec validate --all --strict` 12/12, skills check): passed.
- `pnpm test:coverage`: 820 tests passed; all files 98.7% statements.
- `pnpm build`: passed.
- `pnpm test:e2e`: 120 passed (15 new in `e2e/churn-risk.spec.ts`).

## Related artifacts

- Proposal: `openspec/changes/add-churn-risk-screen/proposal.md`
- Specs: `openspec/changes/add-churn-risk-screen/specs/`
- Design: `openspec/changes/add-churn-risk-screen/design.md`
- Tasks: `openspec/changes/add-churn-risk-screen/tasks.md`
- ADR: Not applicable (a local, reversible screen).

## Usage

Sign in as the sales manager, finance or a salesperson and choose "Clientes em risco" in the menu, or open `/clientes-em-risco?vendedor=<código>&segmento=<segmento>`.

## Implementation notes

- "Current contact" is decided on the client: `contato.em >= calculadoEm` of the item. The server still refuses a second record with `CONTATO_JA_REGISTRADO`.
- The deadline rule (5 business days, no holidays) is provisional in the backend (question 20); the page only shows the dates the API sends.
