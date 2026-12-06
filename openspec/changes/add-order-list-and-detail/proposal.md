## Why

The salesperson has no way to follow the orders of her portfolio: "Meus pedidos" is a placeholder and the order page only shows the number, the status, and the submission state. To answer a client without asking anyone, she needs the list with the status and the ERP number, and the page of each order with its items and the history of every change, with date, time, and who made it. This change implements FRONT-06 (US-009; RN-08, RN-12) on top of the order list contract of BACK-10 (`GET /pedidos`, `backend-pta-squad-safira` PR #41) and the order contract of BACK-06 (`GET /pedidos/{id}`, which already returns the items and the history).

## What Changes

- "Meus pedidos" (`/pedidos`) lists the orders of the salesperson's portfolio, from the most recent to the oldest (the server's order), with "Os pedidos dos seus clientes, do mais recente para o mais antigo.", the columns Pedido, Cliente, Data, Status, Nº ERP ("—" when there is none), and Total, and a row that opens the order. The text differs from the prototype ("que você criou") because the salesperson also sees the orders the sales manager created for her portfolio (RN-08).
- Filters "Filtrar por cliente" (company name, code, or CNPJ, searched by the server) and "Todos os status" with the eight statuses. The filters and the page live in the address; a new filter goes back to the first page. Pages of 25 with the design system's pagination.
- The list is ready to receive the "Vendedor" column, hidden by default, for FRONT-17.
- The order page gains "← Voltar", the line "<cliente> · <vendedor> · Montado no portal", "Nº no ERP: <numeroErp>", the banners of `RASCUNHO` ("Rascunho salvo.") and `BLOQUEADO_POR_CREDITO` ("Pedido barrado: crédito insuficiente.") with "Continuar montando", the "Itens" table with the total, and the "Histórico de status" from the newest change to the oldest.
- The client profile replaces "Nenhum pedido no portal ainda." with the client's latest orders in the portal and shows the date of the last order (`ultimoPedidoEm`, a day sent at midnight UTC).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: the order list, its filters, pages, and states; the complete order page (items, history, banners by status). The capability is still introduced by the active changes `add-new-order-screen` (FRONT-04) and `add-order-submission-states` (FRONT-05), not archived yet.
- `customers`: the block "Pedidos deste cliente no portal" of the profile lists the client's orders and the date of the last one.

## Impact

- Business: the salesperson answers "where is my order?" from the list and the order page, with the ERP number and the history (US-009, RN-12).
- Security: the server decides which orders each person sees (RN-08) and ignores the salesperson filter for a salesperson; the portal only shows what the API returns for the signed-in user.
- API contract: consumes `GET /pedidos` as published in `openapi.json` of BACK-10 (PR #41 for the contract and #43 for the route, both merged into `develop` of the back end), with the client filter `cliente` and the `clienteId` parameter for the client profile (commit `f3a0bcd`), and `GET /pedidos/{id}` of BACK-06 (`develop`). Every answer is validated with Zod at the feature boundary. Until the route is merged, it exists only in MSW. No API change requested by this change.

## In scope

- `/pedidos` for the salesperson: list, filters, pages, states, and the phone layout.
- `/pedidos/:id`: back link, client and salesperson line, ERP number, banners by status, items, and history.
- The client's orders and the last order date in the client profile.
- MSW handlers for `GET /pedidos`, unit tests for every scenario, and a Playwright + axe test of the list and the order page, desktop and 390 px.

## Out of scope

- The "Pedidos" menu of the sales manager and finance, the "Todos os vendedores" filter, and the "Vendedor" column shown (FRONT-17).
- The origin "PDF <arquivo>" in the order page line (triage, Sprint 3).
- "Encaminhar ao financeiro", the salesperson's justification, and the refusal banner (FRONT-16).
- Sorting the list on the screen: the order is fixed by the server.
