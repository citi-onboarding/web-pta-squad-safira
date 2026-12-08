## Why

Fernanda, the sales manager, builds the weekly sales report by hand every Monday. The API already serves the week (`GET /painel/semana`), the overdue clients (`GET /painel/clientes-em-atraso`) and the contracts (`GET /contratos`), but `/painel` is still a placeholder (FRONT-07, S3T07; US-013, US-014, US-022).

## What Changes

- `/painel` becomes the "Painel do comercial" with two tabs, "Semana" and "Clientes em atraso", and the time of the last receivables sync.
- "Semana": sales of the week (orders placed, question 16) against the previous week, the gauge of `DESIGN.md`, overdue and high-risk counts as of today, and bars by salesperson and by state. The week is chosen with "‹" and "›" and kept in the address (`?data=`).
- "Clientes em atraso": the overdue clients, largest delay first, filtered by salesperson, 25 per page; opening a client shows its overdue receivables on the same screen.
- A box of contract notices for the GERENTE only: contracts in "Avisar" or "Prazo de aviso vencido", with the blocking warning of question 3.
- FINANCEIRO gets "Painel do comercial" at the end of its menu and sees the dashboard without the notices.
- The dashboard reads the server again every minute while it is open and when the window regains focus (PRD F13, criterion 4).

## Capabilities

### New Capabilities

- `sales-dashboard`: the dashboard page, its tabs, week navigation, overdue clients and contract notices.

### Modified Capabilities

- `auth`: the FINANCEIRO menu ends with "Painel do comercial".

## Impact

- **Business:** replaces the manual weekly report; numbers follow the server's rules, the screen computes no sales.
- **Security:** the server keeps deciding access (`/painel/*` for GERENTE and FINANCEIRO, `/contratos` for GERENTE only); the screen asks for contracts only as GERENTE.
- **API contract:** reads `WeeklySummary`, `OverdueClientList` (with `codigoVendedor`, backend PR #60), `ContractList` and the `titulosVencidos` of `CustomerProfile`. Schemas are copied by hand from the backend `openapi.json`. Until PR #60 merges, the real API omits `codigoVendedor` and the overdue tab shows its error state.
- **Documentation:** `docs/changes/add-sales-dashboard-screen.md`.

### In scope

- The page, both tabs, notices, finance menu entry, MSW default handlers, unit and e2e tests.

### Out of scope

- "Marcar como tratado" and the notice count in the menu (E03), "Evolução mensal" (E05), orders waiting for finance for more than one business day (E07).
- The link from the risk card to the churn-risk list until FRONT-10 is in `develop`.
- The RNF of 3 s with the full history, measured in QA-01.
