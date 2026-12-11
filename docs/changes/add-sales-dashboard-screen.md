---
change_id: add-sales-dashboard-screen
date: 2026-12-08
status: in-progress
owners: [Gabriel Freitas de Albuquerque]
tags: [dashboard, sales, overdue-clients, contracts]
related_adrs: []
openspec_change: openspec/changes/add-sales-dashboard-screen/
---

# Sales dashboard screen (FRONT-07)

## Objective

Replace the `/painel` placeholder with the sales dashboard, so the sales manager stops building the weekly report by hand (S3T07; US-013, US-014, US-022).

## Change made

- New feature `src/features/dashboard` with schemas copied from the backend `openapi.json` (`WeeklySummary`, `OverdueClientList` with `codigoVendedor` from backend PR #60, `ContractList`, and the `titulosVencidos` of the client profile), query options, the gauge math ported from the manager app, and the components of the week, the overdue list and the contract notices.
- `src/app/routes/sales-dashboard-page.tsx` composes the page; `data`, `aba`, `vendedor` and `pagina` live in the address.
- `DataTable` gains an optional `rowDetail`, shown in a full-width row under the row and inside the phone card.
- FINANCEIRO gets "Painel do comercial" at the end of its menu.
- Default MSW handlers for `/painel/semana`, `/painel/clientes-em-atraso` and `/contratos`.

## Resulting behavior

- Week tab: sales of the week ("Pedidos feitos na semana") against the previous week with arrow and spoken text, the gauge, today's overdue and high-risk counts, and bars by salesperson and by state; "‹" and "›" move the week, "›" is disabled on the current week by the server's clock; while another week loads the heading already names it, the buttons keep their place and focus, and the numbers on screen stay visible, marked busy.
- Overdue tab: the list in the server's order, the salesperson filter (by ERP name, labelled with the portal name), 25 per page; a client opens its overdue receivables in place.
- The GERENTE sees "{n} aviso(s) pedem ação" with each contract as "Avisar até {data}" or "Prazo de aviso vencido em {data}" and the blocking warning; FINANCEIRO does not, and the page does not ask for contracts.
- Every block has its loading and error states; the dashboard reads the server again every minute and on window focus.

## Impact

- Reads four backend routes; no new route. Needs backend PR #60 merged first, otherwise the real overdue list has no `codigoVendedor` and the tab shows its error.
- The FINANCEIRO menu changes; S3T05 and S3T08 also change `role-access.ts`, so their merges must keep every change.
- The one-minute refresh is a decision for the squad manager (PRD F13, criterion 4).

## Validations executed

2026-12-08, Node 22.23:

- Red (a602c27): the 38 page tests, the feature tests (missing modules), 2 role-access and 2 `DataTable` tests failed. The finance case of `auth-routes.test.tsx` was missed in Red and updated in Green.
- Green (13b020c): 798 unit tests passed; dashboard and sign-in e2e: 19 passed.
- `pnpm format:check`: passed.
- `pnpm verify` (typecheck, lint, tests, `openspec validate --all --strict`, skills): passed; 798 tests, OpenSpec 12/12.
- `pnpm test:coverage`: 798 passed, 98.55% statements, 95.24% branches.
- `pnpm build`: passed.
- `pnpm test:e2e`: 115 passed, including axe in desktop and 390 px, light and dark.
- `openspec validate add-sales-dashboard-screen --strict`: valid.

Review fixes, 2026-12-08:

- Red (0c202f4): the 3 new or changed page tests failed (two clicks on "‹" while loading, a past week that fails, the notice texts); 37 passed.
- Green (d1cb5e0): 40 page tests passed.
- `pnpm format:check`, `pnpm verify` (800 tests, OpenSpec 12/12), `pnpm test:coverage` (800 passed, 98.55% statements), `pnpm build`: passed.
- `pnpm test:e2e`: 115 passed.

## Related artifacts

- Proposal: `openspec/changes/add-sales-dashboard-screen/proposal.md`
- Specifications: `openspec/changes/add-sales-dashboard-screen/specs/sales-dashboard/spec.md`, `openspec/changes/add-sales-dashboard-screen/specs/auth/spec.md`
- Design: `openspec/changes/add-sales-dashboard-screen/design.md`
- Tasks: `openspec/changes/add-sales-dashboard-screen/tasks.md`
- ADR: Not applicable (one screen; the refresh interval is local to the dashboard queries).

## Usage

Sign in as the sales manager or finance and open "Painel do comercial". Links such as `/painel?data=2026-11-23` or `/painel?aba=atraso&vendedor=Patr%C3%ADcia+Lins` open that view.

## Implementation notes

- Out of scope: "Marcar como tratado" and the menu count (E03), "Evolução mensal" (E05), orders waiting for finance (E07), and the link from the risk card until FRONT-10 is in `develop`.
- The RNF of 3 s with the full history is measured in QA-01.
