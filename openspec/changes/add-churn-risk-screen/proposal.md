## Why

DATA-06 writes a churn risk for every active client each week, and the backend contract of S3T05 (backend PR #48, merged into `develop` as `948f349`; implementation in PR #53) already publishes the list and the contact record. The sales manager needs the screen "Clientes em risco" to see whom to chase, whether the salesperson already called, and which high-risk client is past the contact deadline; the salesperson needs the same list for their own portfolio, and every profile needs the risk instead of the "appears here when calculated" text (S3T05 / FRONT-10; US-027, US-028, US-004, RN-08, RN-18, RN-20).

## What Changes

- New page `/clientes-em-risco`, "Clientes em risco", for GERENTE, FINANCEIRO and VENDEDOR, reading `GET /clientes-em-risco?vendedor=&segmento=`:
  - the time of the latest calculation, and the high and medium risk clients in the order the server sends;
  - per client: name and code (link to the profile), salesperson (all-portfolio roles only), band, main reason, last purchase, revenue in the last 12 months, and the contact state (deadline, "Contato atrasado", or the recorded contact);
  - filters by salesperson (GERENTE and FINANCEIRO) and by segment (every role), kept in the page address and sent to the server;
  - loading, error, "not calculated yet", and empty states, and the 390 px phone layout.
- "Marcar contato" for GERENTE only: a confirmation, then `POST /clientes-em-risco/{riscoId}/contato`; the row shows who recorded it and when. The two 409 answers (`CONTATO_JA_REGISTRADO`, `RISCO_DESATUALIZADO`) and a 404 reload the list and explain why.
- Menu: "Clientes em risco" for the three roles. ADMINISTRADOR keeps no access.
- Client profile: the reserved churn-risk card shows the band, the main reason and the calculation date from `CustomerProfile.risco`, and keeps the current text when `risco` is `null`.
- A shared risk band chip (Alto, Médio, Baixo) following DESIGN.md: words, outline/fill and icon; no green or yellow, and red stays for errors.

## Capabilities

### New Capabilities

- `churn-risk`: the "Clientes em risco" page, its filters, the contact deadline display and the contact record.

### Modified Capabilities

- `auth`: "Menu by role" gains "Clientes em risco".
- `customers`: "Profile states" shows the calculated churn risk instead of only the reserved text.

## Impact

- Business: the manager chases the right salesperson and sees late contacts at a glance; the salesperson sees the at-risk clients of their own portfolio.
- Security: the server decides the portfolio from the session (RN-08); the page never sends `vendedor` for a VENDEDOR (the contract answers 403), and only shows "Marcar contato" to GERENTE, whom the server also checks.
- API contract: consumes `ChurnRiskList`, `ChurnRiskListItem`, `ChurnRiskContactProblem` and `CustomerProfile.risco` as published in `openapi.json` of the backend at `948f349`, validated with Zod at the feature boundary. No contract change. Until PR #53 is deployed, the profile answers `risco: null` and the list route does not exist: tests and the browser checks use the contract shapes through MSW and page routing.
- Dependencies: none new.

## In scope

- The page, the filters, the contact record, the menu entry, the profile risk card, the shared risk chip, unit and page tests with MSW, and Playwright + axe tests in both themes at desktop and 390 px.

## Out of scope

- The manager app tab (MOB-02, S3T13) and the salesperson's home banner (US-028 "Should", E02).
- The dashboard card that counts clients at risk (S3T07).
- Editing or deleting a contact, a contact history, holidays in the deadline (question 20 stays provisional in the backend).
- A warning when the weekly calculation did not run (US-026); the page shows the calculation time so a stale list is visible.
