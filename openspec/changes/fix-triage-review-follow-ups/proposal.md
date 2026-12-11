## Why

Follow-ups of the PM review of #46 (S3T19), and the Sprint 3 audit of 11/12:

- The note under the agent's steps says the agent only consults the customer registry. Since IA-03 and IA-04, the agent also reads products, the customer's status, credit and overdue receivables in a purchase order, and whether a contract number is registered.
- `TOTAL_ACIMA_DO_LIMITE` comes from the server's reading and does not follow the review, while the page's "Total pelo preço do ERP" does.
- A kept line with an inactive product does not block "Confirmar e montar o pedido" (RN-04). The server refuses it with 422 `PRODUTO_INATIVO`, but only after the person confirms.

## What Changes

- The note names the tools the agent really uses.
- The total-above-limit alert is recomputed from the reviewed ERP total and the available limit.
- An inactive product in a kept line disables the confirmation, with the reason.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `triage`: the note on what the agent does, the total-above-limit alert, and the confirmation.

## Impact

`src/features/triage/` (messages, `lib/order-review.ts`, `components/order-draft-items.tsx`) and their tests. No API change.
