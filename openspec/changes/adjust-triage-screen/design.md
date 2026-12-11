## Context

The triage result is built from `GET /triagem/:id`. The item review lives only in the page and reaches the server at confirmation. `pedido.totalErpCentavos` and `pedido.alertas` are computed by the server from the document as the agent read it.

## Goals / Non-Goals

Improve the review before confirmation with the data already received. No contract change, no new shared component, no ADR (local and reversible).

## Decisions

Decided by the task; the PM may revise them:

- Removed items stay out of the document-price total and of the "parcial" count. "Parcial" counts the items that stayed in the draft and did not enter the document-price sum (no document price, different unit, or no catalog product).
- New functions and names are in English camelCase; names that already exist or come from the task keep their form. Comments only when indispensable.
- ERP total (Q1): show `pedido.totalErpCentavos` as the server sends it (US-025, "when the triage finishes"). It does not follow the review.

From the task:

- The categories shown in the error tone are listed once, in `lib/triage-problems.ts`, and used by the client and item alerts. Every other category stays information, including `NOME_DIFERENTE_DO_CADASTRO`.
- The document-price total is a pure function in `lib/order-review.ts`.
- Units are compared ignoring case, in both the quantity review and the price comparison.
- The document column is sticky from `lg` only; the layout below `lg` does not change.

This delta uses ADDED requirements because the base `triage` spec still lives in `add-triage-screen`. When both are synced, these sentences of the base are replaced: the agent note ("Triage result"), the unit mismatch and merged item texts, and "Order alerts" ("Order items read").

## Risks / Trade-offs

Error banners are announced at once by screen readers, so a result with several blocking alerts announces each one.

## Open Questions

The points below are written in the spec as proposed and need confirmation before Red:

- **Q2. "Ajustar quantidade".** Offered both before and after "Confirmo a soma"; a valid quantity resolves the item; "Desfazer" returns to the unconfirmed sum.
- **Q3. Items still pending** (for example an unconfirmed sum) do not enter the document-price total and are counted in "parcial", since their quantity is not checked yet.
- **Q4. Document unit.** A different unit shows as "R$ 2,00 por M". A document price without a unit is shown but not compared.
- **Q5. Product chosen by the person** counts as linked to the catalog. The chosen product then needs to keep its table price.
- **Q6. When the totals show:** while the triage awaits confirmation and has an item in the catalog, in the client section, even before a client is chosen.
- **Q7. Alert whose `posicao` matches no item** stays at the top.

## Follow-ups (out of scope)

- A checked or merged item with an inactive product does not block confirmation (RN-04).
- `TOTAL_ACIMA_DO_LIMITE` is not recalculated after the review.
- After adjustments in the review, the ERP total and the document-price total describe different orders.

## Migration Plan

Deploy the front end normally.
