## Why

The first version for DistriLux, due before the meeting on 02/12, is the sign-in plus the client portfolio: a salesperson must find a client of their own portfolio and see whether and how much the client can buy (US-004, RN-01, RN-02, RN-08). The `/clientes` page is still a title only. FRONT-04 (new order) starts from the client profile, so it is blocked until this exists. The API is ready: BACK-05 published `GET /clientes` and `GET /clientes/{id}`, and BACK-03 published `GET /sync/status`.

## What Changes

- Replace the `/clientes` placeholder with the client list: a search field (name, code, or CNPJ with or without punctuation) that searches while the person types, after a short pause; the portfolio shown without typing; the columns of the prototype; the loading, empty ("Nenhum cliente encontrado na sua busca."), "refine the search" (more than 60 matches), and error states.
- Add the client profile at `/clientes/:id`: name, status chip, code, CNPJ, segment, city and state, salesperson; the credit summary (limit, open, overdue, available, which may be negative) with a usage bar and the sum "Limite − Em aberto − Vencido = Disponível"; the overdue receivables or "Nenhum título vencido."; a reserved place for the churn risk; the time the ERP data was synchronized.
- "Novo pedido" on the profile: for an active client it leads to the new-order address that FRONT-04 will create; for a blocked or inactive client it is disabled with the reason next to it (RN-02).
- "Subir documento na triagem" on the profile leads to the triage page that FRONT-08 will build, and the block "Pedidos deste cliente no portal" shows "Nenhum pedido no portal ainda." until orders exist.
- A client the API does not return (another portfolio or missing) shows "Cliente não encontrado", with the way back to the list.
- Show the ERP sync indicator in the header of every signed-in page, from `GET /sync/status` ("Sincronizado com o ERP em …" or "ERP fora do ar · dados de …"), and, when the ERP is down, the banner at the top of the content.
- Give the sales manager and the finance role the "Clientes" menu entry, as in the prototype and PRD 4.2; the administrator still has no access to clients.
- The search term stays in the page address, so going back from a profile keeps the search.

## Capabilities

### New Capabilities

- `customers`: finding clients of the signed-in user's portfolio and reading a client's profile and credit position.
- `erp-sync`: telling the signed-in user when the portal data was last synchronized with the ERP.

### Modified Capabilities

None. The menu entries of the `auth` capability (FRONT-01) are not archived yet; the access of each role to the client area is specified in `customers`.

## Impact

- Business: the first version can be sent to DistriLux; salespeople see the real available credit and whether a client can buy before calling the client.
- Security: the portal shows only what the API returns; the portfolio is decided by the server from the session (RN-08). Hiding the "Vendedor" column for salespeople is presentation only. No new browser secret; requests stay relative and carry the session cookie.
- API contract: consumes `GET /clientes`, `GET /clientes/{id}` (BACK-05, branch `feat/customersApi`), and `GET /sync/status` (BACK-03, pull request #16) as published in their `openapi.json`; no change to the API. Responses are validated with Zod at the feature boundary.
- Navigation: `/clientes/:id` is new; the "Clientes" entry is added to the GERENTE and FINANCEIRO menus (after their initial page, which does not change).
- Documentation: change summary in `docs/changes/`.

### In scope

- The `customers` and `erp-sync` features, the two client pages, the header indicator, the menu entries, unit tests with MSW, and Playwright + axe tests including the 390 px phone width.

### Out of scope

- The "↻ Atualizar do ERP" button (US-003): `POST /sync/clientes/:codigo` is administrator-only today.
- The new-order and triage pages themselves (FRONT-04 and FRONT-08); this change only links to them.
- The sentence "Uma nova tentativa acontece automaticamente às [hora]." of the prototype's ERP down banner: `GET /sync/status` does not return the time of the next attempt.
- Churn risk data (FRONT-10) and the list of the client's orders (FRONT-06): only reserved places.
- The high-risk banner of the list (US-028, Should).
- Page-by-page navigation beyond the first 60 matches: the prototype asks the person to refine the search instead.
- Accent-insensitive search: decided by the API (BACK-05 leaves it out).
- Installing the portal as a phone web app: a separate change.
