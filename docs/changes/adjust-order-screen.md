---
change_id: adjust-order-screen
date: 2026-12-03
status: in-progress
owners: [Gabriel Freitas de Albuquerque]
tags: [front-end, orders, front-04, search, accessibility]
related_adrs: [ADR-002]
openspec_change: openspec/changes/adjust-order-screen/
---

# New order screen adjustments (FRONT-04)

## Objective

Apply the PM's review of FRONT-04 after PR #20. Make products easier to find, keep the search available while building an order, and make the item card more compact on a phone.

## Change made

- The orders feature loads the active catalog from `GET /produtos` without a search term. It derives the page count from the API page size and rejects catalogs that need more than 50 pages (1,000 products) after the first response. It deduplicates products by ID and retries an inconsistent snapshot once.
- The catalog query uses a 60-second stale time. A memoized Fuse.js index matches product descriptions in the browser after a 300 ms debounce, ignoring accents and case. ERP code matching is literal.
- The order screen uses the shared `TextField` clear action and the shared `DataTable` mobile action beside the subtotal.

## Resulting behavior

- Typing `futa` finds `Fita isolante`. The autocomplete shows up to eight products and asks the user to refine the term when more match. If the catalog needs more than 50 pages (1,000 products), the screen shows a load error after requesting only page one.
- While the order is sent and after a send error, the − and + buttons and the search results kept on screen lock with the items (FRONT-05), so nothing changes an order that is in the ERP or may be.
- Adding or summing a product keeps the term and results on screen. The × clears the search, and the quantity-summed notice appears alongside the results. The prototype clears the search on add. The PM approved keeping it on December 3, 2026.
- At 390 px, Código, Produto, and Un align with their values. Table price, quantity, and subtotal sit closer together, and Remover sits beside the subtotal. Lines separate the product data from the table price and the quantity from the subtotal.
- On the phone card, where the browser shows no number arrows, each item's quantity has − and + buttons beside the field that change it by one. − is unavailable at 1 and + at 9999. Each button is 44 × 44 px, within the 40 px touch target of `DESIGN.md` (PM review, 2026-12-05; the first version had 22 px arrows inside the field). The desktop table keeps the browser's arrows and fits a 1280 px laptop.

## Impact

- The first search fetches the catalog in pages. The reference catalog of about 60 products takes three requests at 20 products per page. Changes to the search term reuse the cached catalog.
- External impact is limited to how the portal calls the existing endpoint. The API contract and order autosave continue to work as before.

## Validations executed

The full gate results below are from the Refactor run on December 3, 2026.

After the 50-page catalog limit on December 4, 2026 (Node 22.23.5): `pnpm format:check` passed, `pnpm verify` passed four times in a row with 527 tests, `pnpm test:coverage` passed with 97.79% line coverage, `pnpm test:e2e` passed 81 Chromium tests, and `pnpm build` passed with the same 563.58 kB bundle warning. The details are in [tasks.md](../../openspec/changes/adjust-order-screen/tasks.md), section 6.

After stacking on FRONT-17 on December 5, 2026 (the locks of 8.5 and 8.6): `pnpm format:check` passed, `pnpm verify` passed with 746 tests and eleven OpenSpec items, `pnpm test:coverage` passed (746 tests), `pnpm test:e2e` passed 105 Chromium tests, and `pnpm build` passed.

After the PM review on December 5, 2026 (catalog reload tests, − and + buttons on the phone card, 1280 px table check): `pnpm format:check` passed, `pnpm verify` passed with 534 tests and eight OpenSpec items, `pnpm test:coverage` passed (534 tests), `pnpm test:e2e` passed 82 Chromium tests, and `pnpm build` passed.

After the card dividers and quantity arrows on the night of December 4, 2026: `pnpm format:check` passed, `pnpm verify` passed three times in a row with 530 tests, `pnpm test:coverage` passed with 97.8% line coverage, `pnpm test:e2e` passed 81 Chromium tests, and `pnpm build` passed with a 564.88 kB bundle warning. See section 7 of the tasks.

- `pnpm format:check` passed. `pnpm verify` passed typecheck, lint, 527 tests across 64 files, strict validation of eight OpenSpec items, and the skills checks.
- `pnpm exec openspec validate adjust-order-screen --strict` passed. `pnpm test:coverage` passed with 97.79% line coverage.
- `pnpm test:e2e` passed 81 Chromium tests. `pnpm build` passed with a Vite warning about the 563.64 kB minified JavaScript bundle.
- The `verify` and coverage runs used the default Vitest worker configuration. See the [tasks](../../openspec/changes/adjust-order-screen/tasks.md) for the dated results.

### Tests for the three adjustments

- **Typo tolerance and catalog limit.** [Finds a typo across the catalog without a request for each term](../../src/features/orders/__tests__/order-editor.test.tsx#L236), [loads a catalog of exactly fifty product pages](../../src/features/orders/__tests__/order-editor.test.tsx#L274), and [rejects a catalog over fifty product pages after the first page](../../src/features/orders/__tests__/order-editor.test.tsx#L301). The [eight-result test](../../src/features/orders/__tests__/order-editor.test.tsx#L327) verifies the refinement message.
- **Search retention and clearing.** [Adds the product with its quantity and keeps the search until cleared](../../src/features/orders/__tests__/order-editor.test.tsx#L400) exercises the × and verifies that the item stays in the order. [Sums a repeated product and says the resulting quantity](../../src/features/orders/__tests__/order-editor.test.tsx#L447) verifies that the notice and results remain visible together.
- **Compact card.** [Aligns the compact item card at 390 px](../../e2e/new-order.spec.ts#L301) verifies label and value alignment, the position of Remover beside Subtotal, horizontal overflow, and axe in the light and dark themes.

## Related artifacts

- [Proposal](../../openspec/changes/adjust-order-screen/proposal.md)
- [Design](../../openspec/changes/adjust-order-screen/design.md)
- [Orders specification](../../openspec/changes/adjust-order-screen/specs/orders/spec.md)
- [Tasks and dated validation results](../../openspec/changes/adjust-order-screen/tasks.md)
- [ADR-002 — Search and pages of lists in the browser](../adr/ADR-002-list-search-and-pages-in-the-browser.md)

## Usage

Open an editable order and type a product code or description. Keep adding from the same result list, or use the × to start a fresh search. On a phone, use Remover beside the subtotal to remove an item.

## Implementation notes

- ADR-002 defines the browser search pattern and the 50-page limit, and now covers the product catalog. At 20 products per page, 50 pages are 1,000 products. A 3,000-item budget would mean 150 parallel requests, more than the API's 100 requests per minute.
- New ADR: Not applicable. The catalog follows ADR-002 using the existing endpoint, and the search field and card adjustments are local to the order entry flow.
