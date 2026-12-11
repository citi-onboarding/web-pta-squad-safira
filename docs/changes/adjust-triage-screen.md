---
change_id: adjust-triage-screen
date: 2026-12-10
status: in-progress
owners: [Beatriz Holanda]
tags: [front-end, triage, front-08, accessibility]
related_adrs: []
openspec_change: openspec/changes/adjust-triage-screen/
---

# Triage screen adjustments (FRONT-08)

## Objective

Close gaps in the triage review so the seller sees blocking problems, totals, and price differences before confirming, and can correct a chosen file or a confirmed sum.

## Change made

- The upload area offers "Remover arquivo" before sending, and the same file can be chosen again.
- A merged sum can be confirmed, undone, or replaced by an adjusted quantity.
- The result shows the order total at the ERP price, as sent by the server, and the total at the document price, computed in `lib/order-review.ts`.
- Each item linked to a catalog product compares the document price with the ERP price.
- Price and inactive-product alerts show on their item. The categories shown in the error tone are listed in `lib/triage-problems.ts`.
- New wording for the agent note, the quantity review reason, and the roll conversion.
- From `lg` up, the document column stays in view while the result scrolls, and the viewer fills the column and the screen height.
- Units are compared with the server's equivalences (`lib/units.ts`), such as PC and UND as UN.
- The keyboard focus is kept after the file removal and the sum actions. "Remover arquivo" and "Ajustar quantidade" are secondary buttons.

## Resulting behavior

- Blocked or inactive client, expired contract, inactive product, and total above the credit show as errors. Other alerts show as information.
- "Total pelo preço do PDF" reads "parcial" when a remaining item has no comparable document price or merges more than one document line. Removed items do not count.
- The document price is only a comparison. The order keeps the ERP price (RN-05).
- The ERP total does not follow the review.

## Impact

Only the triage feature changes. The API contract is unchanged, `PUT /pedidos/:id/itens` sends the same body, and there is no new permission, data, or secret.

## Validations executed

- `pnpm exec openspec validate adjust-triage-screen --strict` passed on December 10, 2026 (Node 24).
- Node 22: Vitest on the triage feature and its routes, 207 passed. Typecheck and ESLint on the changed files passed. `pnpm exec playwright test e2e/triage.spec.ts`, 13 passed.
- Node 22, after merging `develop` at `7b7e4ce`:
  - `pnpm format:check` passed.
  - `pnpm verify` passed: typecheck, lint, 1507/1507 tests in 105 files, OpenSpec 20/20, and the skills check.
  - `pnpm test:coverage` passed: 98.11% lines, 95.14% branches.
  - `pnpm build` passed.
  - `pnpm test:e2e`: 186/187 passed, including the 13 triage tests. The only failure is `e2e/churn-risk.spec.ts:390` (the "Só com contato atrasado" filter), which also fails on `develop` at `7b7e4ce` and touches no file of this task.
- The page fit inside the browser's PDF viewer is not checked by the tests.

## Related artifacts

- [Proposal](../../openspec/changes/adjust-triage-screen/proposal.md)
- [Design](../../openspec/changes/adjust-triage-screen/design.md)
- [Triage specification](../../openspec/changes/adjust-triage-screen/specs/triage/spec.md)
- [Tasks](../../openspec/changes/adjust-triage-screen/tasks.md)
- ADR: Not applicable.

## Usage

Open a triage, choose a PDF, and review the result: resolve each pending item, compare the totals, and confirm.

## Implementation notes

- The spec adds requirements on top of `add-triage-screen`, which is not archived. When both are synced, the sentences listed in the design are replaced.
- With several blocking alerts, screen readers announce each one.
- Known limitation: a merged item has one document price from the server, shown on its line, even when its lines have different prices.
- Follow-ups, out of scope:
  - Ask the back end for the price and quantity of each document line, so merged items can enter the document-price total.
  - A checked or merged item with an inactive product does not block confirmation (RN-04).
  - `TOTAL_ACIMA_DO_LIMITE` is not recalculated after the review.
  - After adjustments in the review, the ERP total and the document-price total describe different orders.
- New ADR: Not applicable. The decisions are local and reversible.
