## Why

The salesperson should open the portal and see at once which clients of their own portfolio are at high risk of no longer buying, with the main reason, so they call before the client is lost (E02, US-028 "Should", RN-08, RN-20). The squad manager asked for it in Sprint 3. The backend already answers it: `GET /clientes-em-risco` of S3T05 returns only the session's portfolio to a VENDEDOR.

## What Changes

- On the salesperson's initial page, `/clientes`, a block "Clientes em risco" above the client search, read from `GET /clientes-em-risco` without filters:
  - only the high-band clients of the latest calculation, in the order the server sends;
  - per client: the company name as a link to its profile, the main reason, and the contact state: "Contato até DD/MM/AAAA", "Contato atrasado", or the contact the manager already recorded on this calculation;
  - the time of the calculation (RN-20) and a link "Ver todos os clientes em risco" to `/clientes-em-risco`;
  - no block when the latest calculation has no high-band client (PM review of 09/12/2026, S3T05 card) nor before the first calculation, except while it shows the message of a contact refused in the block;
  - a loading text and a failure text with "Tentar de novo" that never hide the client search.
- The salesperson records the contact attempt here ("Registrar contato", with "Resultado" and "Próxima ação"), with the same dialog as the page "Clientes em risco" (DistriLux answer to question 20, 08/12/2026; backend PR #62). After recording, the entry shows "Contato em DD/MM/AAAA: <resultado>" in place of the deadline.
- GERENTE and FINANCEIRO keep `/clientes` as it is: no block and no request.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `churn-risk`: gains the salesperson's block on the initial page. The capability is introduced by the active change `add-churn-risk-screen`, which is not archived yet, so this delta adds a requirement to it.

## Impact

- Business: the salesperson sees the clients they must call without opening another page; the manager still chases late contacts on "Clientes em risco".
- Security: the server decides the portfolio from the session (RN-08); the block never sends `vendedor`; the server accepts the salesperson's contact only for their portfolio (404 otherwise).
- API contract: consumes `ChurnRiskList` as published in `openapi.json` of the backend at `948f349` (PR #48), through the schemas of `add-churn-risk-screen`. No contract change and no backend work. Until backend PR #53 is deployed, tests and browser checks use MSW.
- Dependencies: none new. This branch starts from `feat/churnRiskScreen` (web, S3T05), whose pull request must merge first.

## In scope

- The block, its states, its unit and page tests with MSW, and Playwright + axe checks in both themes at desktop and 390 px.

## Out of scope

- A contact history, editing a contact, notifications.
- The medium band in the block (it stays on `/clientes-em-risco`).
- The manager app (S3T13) and the dashboard count (S3T07).
- Holidays in the contact deadline (still open with DistriLux).
