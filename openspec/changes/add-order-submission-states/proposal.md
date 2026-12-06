## Why

"Enviar ao ERP" on the order screen only hands over to a placeholder: the salesperson cannot send an order, and nothing tells them whether an order reached the ERP. This change implements FRONT-05 (US-006, US-007; RN-03, RN-07, RN-12) on top of the submission contract of BACK-08 part 1 (`POST /pedidos/{id}/enviar`, `backend-pta-squad-safira` PR #37) and the credit rules of BACK-07, so every outcome of a submission says what happened and what to do, without leaving doubt about whether the order went to the ERP.

## What Changes

- "Enviar ao ERP" (and "Enviar" in the phone bar) sends the saved order to `POST /pedidos/<id>/enviar`, waiting up to 2 min 30 s, because the server may take up to 2 minutes with the ERP's retries. While it runs, the button shows "Enviando ao ERP…", the items, the search, and the other actions are locked, and the screen says "Não feche nem recarregue: o envio continua e não cria pedido em dobro."
- Each answer of the API has its own message, chosen by `codigo`: success, insufficient credit, inactive client, prices changed (modal with a confirmation that sends the new total), ERP refusal, uncertain send ("Erro de envio" with "Tentar de novo"), credit not checked, prices not checked, an unavailable product (listed with a "Remover" button for each), an order without items, an order with finance or already decided, and an order already being sent. Every submission carries the confirmed total (`totalConfirmadoCentavos`). A repeated send of an order already sent is answered like a new send, with the order and its ERP number. When no answer arrives, the portal reads the order again and follows its status.
- An order in `ENVIANDO` (a reload in the middle of a send) keeps the sending state and is read again every 3 s until it leaves `ENVIANDO`; after 3 minutes in `ENVIANDO`, the screen says "O envio está demorando." and offers "Tentar de novo".
- The order screen keeps the items locked in `ENVIANDO` and `ERRO_DE_ENVIO`, and stops saving automatically. This differs from the prototype, which lets the person edit after a send error; the reason is in BACK-08 (a retry must send the same items with the same submission key).
- New minimal order page `/pedidos/<id>`: "Pedido #<numero>", status chip, "Nº no ERP" when there is one, the success notice after a send, and the send error message with "Tentar de novo". FRONT-06 completes it.
- The sales manager may open `/pedidos/<id>`; the salesperson already may.
- The client profile's credit sum and the order's credit box show the new line "− Pedidos enviados não faturados" (BACK-07).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: sending an order to the ERP and showing each outcome; the order page; locked items while sending and after a send error; role access to `/pedidos/<id>`; the unbilled orders line in the credit box. The capability is still introduced by the active change `add-new-order-screen` (FRONT-04), merged in `develop` but not archived yet.
- `customers`: the credit summary of the client profile shows the unbilled orders line.

## Impact

- Business: the salesperson sends the order with one click and always knows whether it reached the ERP; a blocked order shows the limit, the total, and how much it exceeds (US-006), and a price change is only sent after the salesperson confirms the new prices (RN-05).
- Security: the server decides the credit, the client status, the prices, the portfolio (RN-08), and the idempotency of the submission (RN-07). The portal shows only what the API returns for the signed-in user, and the route access only hides pages.
- API contract: consumes `POST /pedidos/{id}/enviar` as published in `openapi.json` of BACK-08 part 1 (PR #37, branch `feat/orderSubmission`) and the `pedidosNaoFaturadosCentavos` field of BACK-07 (`develop`). Until BACK-08 part 2 is merged, the route exists only in MSW. Every answer is validated with Zod at the feature boundary. No API change.
- Routing: new `/pedidos/:id`.

## In scope

- The submission flow, its messages, the price change modal, the locked items, the polling of an order in `ENVIANDO`, and the minimal order page.
- Role access for `/pedidos/:id`.
- The unbilled orders line in the client profile and in the order box.
- MSW handlers for `/pedidos/:id/enviar`, unit tests for every answer, and a Playwright + axe test of the happy path and of the send error with "Tentar de novo".

## Out of scope

- "Encaminhar ao financeiro" and the finance queue (FRONT-16, US-008): the button is not shown.
- The complete order page (items, history, other statuses) and the order list (FRONT-06), and the sales manager's order list (FRONT-17).
- The submission itself, its retries, and its reconciliation with the ERP (BACK-08 part 2).
