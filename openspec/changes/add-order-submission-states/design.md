## Context

FRONT-04 (`add-new-order-screen`, merged in `develop`, not archived yet) left "Enviar ao ERP" as a hand-off (`onSend`) with no submission. BACK-08 part 1 (PR #37 of `backend-pta-squad-safira`, branch `feat/orderSubmission`) publishes `POST /pedidos/{id}/enviar`: 200 with the full order, or a Problem Details body with a stable `codigo` (`JA_EM_ENVIO`, `PRECOS_MUDARAM`, `CREDITO_INSUFICIENTE`, `CLIENTE_NAO_ATIVO`, `ERP_RECUSOU`, `ERRO_DE_ENVIO`, `CREDITO_NAO_CONFERIDO`). Part 2, the route itself, is not merged; until then the route exists only in MSW. BACK-07 (`develop`) added `pedidosNaoFaturadosCentavos` to the credit position. The API client gives up after 10 s by default.

## Goals / Non-Goals

**Goals:**

- One submission flow shared by the order screen and the order page, so both show the same outcomes.
- No state that lets the salesperson believe the order went when it did not, or the opposite.

**Non-Goals:**

- Computing any credit or price in the browser.
- The complete order page and list (FRONT-06), and the finance request (FRONT-16).

## Decisions

- **Submission schemas copied from the contract.** The answers are validated with Zod in `types/orders.ts`, copied from `openapi.json` of PR #37 (commit `a02515c`), like the other order schemas. Alternative: generating types from `openapi.json`; rejected because the repository copies schemas by hand and the contract is still in review.
- **Time limit of 150 s for the submission only** (`timeoutMs: 150_000` in `api/submit-order.ts`). The server may take up to 2 minutes. When the limit passes or the request fails without a `codigo`, the portal reads the order again and follows its status instead of showing an error, because the order may already be in the ERP.
- **Every refused submission reads the order again.** The contract does not say which status each refusal leaves; reading the order keeps the status, the items, and whether they are editable as the server decides. The message of the outcome comes from the refusal, the state from the order.
- **Polling with `refetchInterval` of TanStack Query** while the order is in `ENVIANDO` (3 s), and off for every other status. The 3 minutes count from the latest history entry whose `para` is `ENVIANDO`, falling back to `atualizadoEm` when the history has none, so a reload does not restart the count. The API lists the history from the newest change to the oldest (FRONT-04 hand-off), so the first such entry is the latest.
- **An order already sent answers 200.** The squad manager first asked for 409 `JA_ENVIADO` and then confirmed, on 2026-12-03, the decision recorded in PR #37 (commit `393e2a2`): a repeated send of an order already in `ENVIADO_AO_ERP` answers 200 with the order and its `numeroErp`, without calling the ERP. The screen treats it as any successful send. `JA_EM_ENVIO` keeps `statusPedido` with the order's actual status.
- **"Tentar de novo" calls the same route** with an empty body: BACK-08 resumes the same submission key, so it never duplicates the order (RN-07).
- **Locked items in `ENVIANDO` and `ERRO_DE_ENVIO`**, instead of the prototype's editable items after a send error: the API refuses item changes in these statuses because a retry must send the same payload. Other non-editable statuses keep FRONT-04's message and gain a "Ver pedido" link.
- **The success notice travels in the navigation state** to `/pedidos/<id>`. The page keeps it and clears the state at once (a replace of the same address), so a reload or the browser history does not show it again; the chip and "Nº no ERP" already say the order was sent. The order screen goes to the page once, even when a retry answer and the polled status change arrive together.
- **Unconfirmed send.** When the send fails without a code and reading the order again also fails, the screen cannot tell whether the order reached the ERP. It says so and offers "Tentar de novo", which the server resumes without duplicating (RN-07). A ref guards the submission, so a double click sends one request even before the button is disabled.
- **The 3 minutes count from the most recent `ENVIANDO` change by date**, not by position, so the count does not depend on the order of the history.
- **"Cliente não encontrado no ERP: não pode receber pedido novo."** for `NAO_ENCONTRADO`, a text the card does not give, following the profile's "Cliente bloqueado/inativo" texts. Decided without the squad manager because of the deadline; may be revisited.
- **`PRECOS_MUDARAM` with no item.** PR #37 (commit `f3346e0`) lets the list be empty when no price changed but the confirmed total is out of date. The dialog then says "O total do pedido mudou desde a sua confirmação. Confira o novo total antes de enviar." with no table, a text the card does not give. Decided without the squad manager because of the deadline; may be revisited.
- **"1 item" / "<n> itens"** in the price dialog instead of the card's "item(ns)".
- **Unbilled orders line.** The order box shows "− Pedidos enviados não faturados" above "Limite disponível", which already deducts it; the profile adds it to the sum and to the share of the limit used.
- **Entry point and texts from FRONT-04.** The flow replaces FRONT-04's `onSend(order)` hand-off: `OrderEditor` sends the order itself, and the route no longer passes a function. Every new text goes to `types/order-messages.ts`, as the FRONT-04 hand-off asks.
- **Credit block without a screen of its own.** The prototype leaves the order above the limit to the team (US-006, US-008). The card answers it: a banner following `DESIGN.md` with the limit, the total, and the excess, and no "Encaminhar ao financeiro" until FRONT-16. The server records `BLOQUEADO_POR_CREDITO`, which stays editable.
- **No `submit-order-button.tsx`.** The card lists it, but the send buttons already exist in the order box ("Enviar ao ERP") and in the phone bar ("Enviar"); both call the same submission hook instead of a third button. The card's `order-totals.tsx` is `order-summary.tsx` in the code.
- **The price table keys its rows by position and product name**, because the refusal carries no product code and two products may share a name.
- **The modal does not close while the confirmation runs**, using the existing `Modal` behavior (RN-07).

## Risks / Trade-offs

- [BACK-08 part 2 may differ from part 1] → The schemas cite the commit they copy; the "Pronto quando" check with the local back end is recorded as pending until part 2 is in `develop`.
- [An order stuck in `ENVIANDO` polls forever] → After 3 minutes the screen offers "Tentar de novo", which lets the server resume the submission.

- [Locking the items could bring back the automatic-save loop that FRONT-04 fixed (a `PUT` after every answer, up to a 429, caused by an unstable `useEffect` dependency)] → The lock does not add dependencies to the saving effect; a test counts the `PUT` calls while sending and after a send error, next to FRONT-04's test that counts them after each answer.

## Migration Plan

Not applicable: no data or API change. Rollback is reverting the change.

## Open Questions

- Archive order: the `orders` delta modifies requirements that `add-new-order-screen` adds. That change must be archived before this one.
