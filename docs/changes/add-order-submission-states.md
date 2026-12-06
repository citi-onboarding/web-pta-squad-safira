---
change_id: add-order-submission-states
date: 2026-12-03
status: in-progress
owners: [Beatriz R. de Holanda Cavalcanti]
tags: [front-end, orders, customers, front-05]
related_adrs: []
openspec_change: openspec/changes/add-order-submission-states/
---

# Order submission states and credit blocks (FRONT-05)

## Objective

Let the salesperson send an order to the ERP from the order screen and know, for every outcome, whether the order reached the ERP and what to do next (US-006, US-007; RN-03, RN-05, RN-07, RN-12).

## Change made

- `api/submit-order.ts` calls `POST /pedidos/{id}/enviar` (BACK-08, PR #37 of `backend-pta-squad-safira`, commit `a971c60`) with a 150 s limit and the required `totalConfirmadoCentavos`: the order total on screen, or the new total after a price confirmation. The 200 is checked as `OrderSubmitted` (in `ENVIADO_AO_ERP` with its ERP number). A refusal with a submission code is returned as data; any other failure is thrown.
- `queries/use-order-submission.ts` is the one submission flow shared by the order screen and the order page. It reads the order again after every refusal and failure, follows an order in `ENVIANDO` until it reaches the ERP, and works out the 3 minutes from the latest change to `ENVIANDO` in the history (listed newest first).
- `orderQueryOptions` reads an order in `ENVIANDO` again every 3 s, and stops for every other status.
- `submission-banner.tsx` shows the message of each outcome, chosen by `codigo`, and lists the products of `PRODUTO_INDISPONIVEL` still in the order, each with "Remover <produto>" on the order screen; `price-change-modal.tsx` is the price dialog on the shared `Modal`, which does not close while the confirmation runs.
- The order screen locks the search, the quantities, "Remover", and "Salvar rascunho e sair" while sending and in `ENVIANDO` and `ERRO_DE_ENVIO`. FRONT-04's saving effect was not changed: the disabled fields keep any change from reaching it.
- New minimal order page `/pedidos/:id` (`order-page.tsx`, `order-detail.tsx`), open to VENDEDOR and GERENTE.
- `pedidosNaoFaturadosCentavos` (BACK-07) in both credit schemas, shown as "− Pedidos enviados não faturados" in the client profile and in the order box.
- Every new text is in `types/order-messages.ts`.

## Resulting behavior

- Sending: "Enviando ao ERP…" on the button, the screen locked, and "Não feche nem recarregue: o envio continua e não cria pedido em dobro."
- Sent: the order page with "Pedido enviado ao ERP: nº <numeroErp>", once (a reload does not show it again). No answer in time: the order is read again and its status decides; an order still editable says "Não foi possível enviar o pedido. Tente de novo."; when the order cannot be read either, the screen says the send could not be confirmed and offers "Tentar de novo".
- Barred by credit: "Pedido barrado: crédito insuficiente." with the available limit, the order total, and the excess; no "Encaminhar ao financeiro" (FRONT-16).
- Client not active: the blocked, inactive, or missing-from-the-ERP message.
- Prices changed: the dialog with each price before and now and both totals; the new total is sent only after "Confirmar novos preços e enviar". With no item listed, the dialog says the confirmed total is out of date.
- ERP refusal: the reason, with the items editable again. Credit not checked, or the time running out before the ERP create call: try again in a moment. Prices not checked: try again in a moment.
- Unavailable product: "Produto indisponível no ERP. Remova o item para enviar o pedido." (or the plural), with each product still in the order and a "Remover" button for each; the message stays while the person removes them and goes away after the last one.
- Order without items on the server: "O pedido está sem itens. Adicione pelo menos um item para enviar."
- Order with finance or already decided (`ENVIO_NAO_PERMITIDO`): the order screen shows that the order no longer accepts changes, with "Ver pedido"; when the order cannot be read again, "Este pedido não pode ser enviado por aqui: está “<status>”."
- Send error: "Erro de envio. O ERP não confirmou o pedido. …" with "Tentar de novo", which never says the order was not created.
- Already being sent (only `ENVIANDO`): the sending state, read again every 3 s; after 3 minutes, "O envio está demorando." with "Tentar de novo".
- Already sent: the API answers a repeated send with 200 and the order, without sending it again, so the order page shows "Pedido enviado ao ERP: nº <numeroErp>" as for any send.

| Checklist item of the card                                           | Test                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Durante o envio não dá para editar nem clicar de novo.               | `order-submission.test.tsx` › "locks the screen while the submission runs and sends only once"; "locks the items of an order with a send error and saves nothing"                                                                                                                                                                                                   |
| Pedido barrado mostra limite, total e quanto passou.                 | `order-submission.test.tsx` › "shows the limit, the total, and the excess of an order barred by credit, and reads it again"                                                                                                                                                                                                                                         |
| Preço novo só é enviado depois de "Confirmar novos preços e enviar". | `order-submission.test.tsx` › "sends the new total only after the confirmation, and stays open while it runs"; "goes back to the order without sending and reads it again"                                                                                                                                                                                          |
| Erro de envio oferece "Tentar de novo" e explica que não duplica.    | `order-submission.test.tsx` › "explains the send error without saying the order was not created"; `e2e/order-submission.spec.ts`; "keeps offering to try again when a retry answers … and the order stays in ERRO_DE_ENVIO" (PM review, 2026-12-05: a refusal after an inconclusive reconciliation keeps the order locked in BACK-08, so the retry stays on screen) |
| A ficha mostra a linha de pedidos enviados não faturados.            | `customer-detail.test.tsx` › "subtracts the orders sent and not billed yet in the sum (BACK-07)"                                                                                                                                                                                                                                                                    |

## Impact

- Routing: new `/pedidos/:id`; the sales manager may open it, and still has no `/pedidos` (FRONT-17).
- The credit schemas of `orders` and `customers` now require `pedidosNaoFaturadosCentavos`, which the API sends since BACK-07; the test data of both features and of the e2e tests carry it.
- `OrderEditor` no longer takes `onSend`: it sends the order itself.
- No API change. The tests use MSW and the e2e simulation; a real send was checked with the local back end on BACK-08 part 2 (PR #40), before its merge.

## Validations executed

2026-12-03, Node 22.23 (the version the project requires), after the BACK-08 contract review (tasks 7.1 to 7.4):

- `pnpm format:check`: passed.
- `pnpm verify`: passed; 67 test files and 609 tests, typecheck, lint, `openspec validate --all --strict` 8/8, and the skills check.
- `pnpm test:coverage`: 609 tests passed; 98.13% statements, 93.83% branches, 97.42% functions, 98.09% lines.
- `pnpm test:e2e`: 83 passed, including the 4 of `e2e/order-submission.spec.ts` (axe with no violations and no horizontal scroll, desktop and 390 px).
- `pnpm build`: passed (Vite's chunk-size warning, not an error).
- `openspec validate add-order-submission-states --strict`: valid.

## Related artifacts

- Proposal: `openspec/changes/add-order-submission-states/proposal.md`
- Specifications: `openspec/changes/add-order-submission-states/specs/orders/spec.md`, `openspec/changes/add-order-submission-states/specs/customers/spec.md`
- Design: `openspec/changes/add-order-submission-states/design.md`
- Tasks: `openspec/changes/add-order-submission-states/tasks.md`
- ADR: Not applicable. The flow lives inside the `orders` feature and is reversible; no cross-cutting decision.

## Usage

On `/pedidos/<id>/editar`, a salesperson or the sales manager presses "Enviar ao ERP" (or "Enviar" at 390 px). The order page opens at `/pedidos/<id>`.

## Implementation notes

- The "Pronto quando" check with the local back end passed on 2026-12-03 (task 5.3): with the back end on BACK-08 part 2 (PR #40, commit `19e148a`) and the PTA test ERP, a real send ended on the order page with "Pedido enviado ao ERP: nº 70027".
- An order already sent answers 200 (PR #37, commit `393e2a2`), as the squad manager confirmed on 2026-12-03 after first asking for 409 `JA_ENVIADO`.
- The BACK-08 contract review (PR #37, commits `0039f0b` to `a971c60`) made the body required and added `PRECOS_NAO_CONFERIDOS`, `PRODUTO_INDISPONIVEL`, `PEDIDO_SEM_ITENS` (provisional name), and `ENVIO_NAO_PERMITIDO`; the screen follows it (tasks 7.1 to 7.5).
- The 3 minutes count by the server's clock only once the back end exposes the `Date` header (backend PR #39); without it, the browser's clock is used.
- `/pedidos/:id` is minimal on purpose: FRONT-06 adds the items and the history.
- Archive order: `add-new-order-screen` must be archived before this change, because the `orders` delta modifies requirements it adds.
