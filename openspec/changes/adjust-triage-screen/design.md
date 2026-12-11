## Context

The triage result is built from `GET /triagem/:id`. The item review lives only in the page and reaches the server at confirmation. `pedido.totalErpCentavos` and `pedido.alertas` are computed by the server from the document as the agent read it.

## Goals / Non-Goals

Improve the review before confirmation with the data already received. No contract change, no new shared component, no ADR (local and reversible).

## Decisions

Decided by the task; the PM may revise them:

- Removed items stay out of the document-price total and of the "parcial" count. "Parcial" counts the items that stayed in the draft and did not enter the document-price sum (no document price, different unit, no catalog product, or more than one document line).
- New functions and names are in English camelCase; names that already exist or come from the task keep their form. Comments only when indispensable.
- ERP total (Q1): revised in the PM review of #46. Like the prototype, the total follows the review (`erpTotal` in `lib/order-review.ts`: kept lines × ERP table price), so it describes the same order as the document total. `pedido.totalErpCentavos` is no longer shown.

From the task:

- The categories shown in the error tone are listed once, in `lib/triage-problems.ts`, and used by the client and item alerts. Every other category stays information, including `NOME_DIFERENTE_DO_CADASTRO`.
- The document-price total is a pure function in `lib/order-review.ts`.
- Units are compared with the equivalences of the server's order review, copied to `lib/units.ts`. The two lists must change together.
- The document column is sticky from `lg` only. The viewer receives `#view=FitH`, a request that each browser's PDF viewer may ignore; the layout below `lg` does not change.
- "Ajustar quantidade" and "Remover arquivo" are secondary buttons.

From Q2 to Q7, settled by the task:

- "Ajustar quantidade" is offered before and after "Confirmo a soma"; a valid quantity resolves the item; "Desfazer" returns to the unconfirmed sum.
- Items that merge more than one document line do not enter the document-price total and are counted in "parcial", because the server sends only one price for them. The item's line keeps that price and its difference.
- Pending items do not enter the document-price total and are counted in "parcial".
- A different unit shows as "R$ 2,00 por M". A document price without a unit is shown but not compared.
- A product chosen by the person counts as linked to the catalog and keeps its table price.
- The totals show while the triage awaits confirmation and has an item in the catalog, in the client section, even before a client is chosen.
- An alert whose `posicao` matches no item stays at the top.

This delta uses ADDED requirements because the base `triage` spec still lives in `add-triage-screen`. When both are synced, these sentences of the base are replaced: the agent note ("Triage result"), the unit mismatch and merged item texts, and "Order alerts" ("Order items read").

## Risks / Trade-offs

Error banners are announced at once by screen readers, so a result with several blocking alerts announces each one.

## Follow-ups (out of scope)

- Ask the back end for the price and quantity of each document line, so merged items can enter the document-price total and show every price. The front-end schema is strict, so both sides change together.
- A checked or merged item with an inactive product does not block confirmation (RN-04).
- `TOTAL_ACIMA_DO_LIMITE` is not recalculated after the review.
- After adjustments in the review, the ERP total and the document-price total describe different orders.

## Migration Plan

Deploy the front end normally.
