## Why

A salesperson or the sales manager needs to build an order for a client in the portal, with the table price and the client's available credit always in sight, before sending it to the ERP (task FRONT-04, US-005, US-006, RN-01, RN-06, RN-13). The API from BACK-06 is merged; this change builds the "Novo pedido" screen of the prototype on top of it. The submission (FRONT-05), the order list (FRONT-06), and the blocked-order flow (FRONT-16) start from the draft built here.

## What Changes

- `/pedidos/novo?cliente=<id>` opens the user's draft for the client (`POST /pedidos`): a new one, or the user's open draft or order blocked by credit for that client. The address is replaced with `/pedidos/<id>/editar`, so reloading never opens another draft.
- `/pedidos/<id>/editar` is the order assembly screen of the prototype: back link to the client, title, draft number and save time, product search (up to 8 active products), the item table with quantities, the fixed box with the client, available limit, order total, and available after the order, and the actions "Enviar ao ERP" and "Salvar rascunho e sair". At 390 px a bottom bar shows the total, the available limit, and "Enviar".
- Every change of the items is saved automatically (`PUT /pedidos/<id>/itens`). The status, the totals, and the credit always come from the server's answer; the browser never computes them.
- An order that came back blocked by credit opens for editing like a draft, and the first save shows it as a draft again, as the server answers.
- "Enviar ao ERP" stays enabled when the total is above the available limit, with the warning "Acima do limite disponível: o envio será barrado.", because the server decides the block (US-006, RN-03). Clicking it hands over to FRONT-05.
- The sales manager may open `/pedidos/<id>/editar`; finance and the administrator may not.
- Leftovers of Sprint 1: close the open tasks of the three earlier changes, archive them, and fill the change index.

## Capabilities

### New Capabilities

- `orders`: opening a draft for a client and building its items with the server's totals and credit, from the "Novo pedido" screen.

### Modified Capabilities

None. The client profile keeps its "+ Novo pedido" link to `/pedidos/novo?cliente=<id>`.

## Impact

- Business: salespeople and the sales manager build orders with the real table price and see, while they type, whether the client's credit covers the order.
- Security: the portal only shows what the API returns for the signed-in user; the server decides the portfolio (RN-08), the prices, the totals, and the credit. The route access only hides pages; the API enforces the roles.
- API contract: consumes `GET /produtos`, `POST /pedidos`, `GET /pedidos/{id}`, and `PUT /pedidos/{id}/itens` of BACK-06 as published in `openapi.json` of `backend-pta-squad-safira` (`develop`). Every answer is validated with Zod at the feature boundary. No API change.
- Routing: new `/pedidos/:id/editar`; `/pedidos/novo` stops being a placeholder.

## In scope

- The `orders` feature (types, API functions, query options, components, tests) and the two routes.
- Role access for `/pedidos/:id/editar`.
- MSW handlers for `/produtos` and `/pedidos`, unit tests, and a Playwright + axe test.
- The Sprint 1 leftovers listed above.

## Out of scope

- Sending to the ERP, the price-change modal, the credit block, and the submission errors (FRONT-05). Clicking "Enviar ao ERP" only calls the hand-off point FRONT-05 will implement.
- The order list and the order page (FRONT-06); `api/get-orders.ts` stays as generated for FRONT-06.
- The blocked-order flow and the finance request (FRONT-16).
- The "Meus pedidos" entry for the sales manager (FRONT-17).
- Orders created from a triaged document (the prototype's "Itens vindos de …" banner, US-018).
