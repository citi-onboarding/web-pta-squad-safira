## Why

The administrator has no screen to see the ERP synchronization log. When the ERP is down or the API key reaches its usage limit, the PRD gives Lucas "ver o registro de sincronização com o ERP" (section 4.2, US-002) to see what happened and when the portal tried again. The API already lists the cycles (BACK-04, `GET /sync/registros`). Finance also signs in to "Fila do financeiro", a placeholder for US-008 (Could, outside the sprint). This contradicts US-001, where each person "entra na tela inicial do seu papel". This change implements the first part of FRONT-11 + FRONT-12 (S3T08).

## What Changes

- The ADMINISTRADOR menu gains "Sincronização com o ERP" (`/sync`) after "Usuários". "Usuários" stays the initial page.
- `/sync` shows "Sincronização com o ERP" and "Roda pelo menos a cada hora e busca só o que mudou. A chave do ERP fica só no servidor.". A table with the columns Início, Tipo, Resultado, and Detalhe lists the cycles, newest first, 20 per page, with the page in the address. The start shows as `dd/mm/aaaa hh:mm` in Recife time. The type, result, and detail texts come ready from the server. The result shows in a chip whose look depends on the result code, never on its text. The screen has loading, error with "Tentar de novo", and empty ("Nenhuma sincronização registrada ainda.") states. At 390 px the rows become cards.
- FINANCEIRO no longer sees "Fila do financeiro": the first entry and initial page becomes "Clientes". `/fila` stays out of every menu and takes a signed-in user to the initial page of their role until E07 (US-008) returns it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `erp-sync`: the administrator's synchronization log page.
- `auth`: the FINANCEIRO menu and initial page, and the ADMINISTRADOR menu. The `Menu by role` requirement is also modified by the active change `add-all-orders-for-managers`; this delta keeps its entries.
- `customers`: "Clientes" is the first FINANCEIRO menu entry, followed by "Pedidos", instead of coming after "Fila do financeiro".

## Impact

- Business: Lucas sees what each synchronization did and when it failed or retried (US-002). Sérgio lands on "Clientes" instead of an empty page (US-001).
- Security: the server lists the cycles only for ADMINISTRADOR (403 otherwise). The portal also denies `/sync` to every other role. The ERP key never reaches the browser; the page only shows the texts the API returns.
- API contract: consumes `GET /sync/registros?pagina=` as published in `openapi.json` of `backend-pta-squad-safira` (`SyncRunPage` and `SyncRun`, `develop` at commit `5d2aaef`). The answer is validated with Zod at the feature boundary. No API change is requested.

## In scope

- The `/sync` menu entry, route, page, states, pagination, and phone layout.
- The sync result chip, as a variant of the shared status chip.
- Removing "Fila do financeiro" from the FINANCEIRO menu and redirecting `/fila` to the initial page of the role.
- MSW handler for `GET /sync/registros`, unit tests, role access tests, and a Playwright + axe test at desktop and 390 px.

## Out of scope

- Running a synchronization or refreshing one client from the screen (US-003, Should, `docs/extra.md` E01).
- The detail of each cycle.
- The users screen (FRONT-12), delivered in the second pull request of S3T08 (`add-user-management-screen`).
- The finance queue itself (US-008, E07).
