## 1. OpenSpec

- [x] 1.1 Document the catalog, retained search, and compact card requirements.
- [x] 1.2 Strict OpenSpec validation passed on 2026-12-03.

## 2. Red

- [x] 2.1 Cover fuzzy search, literal codes, catalog paging and refusal, and eight-result autocomplete.
- [x] 2.2 Cover search retention, clearing, and the quantity-summed notice.
- [x] 2.3 Cover the shared layout and 390 px in both themes with Playwright and axe.
- [x] 2.4 Red on 2026-12-03, Node v26.13.1 with NODE_OPTIONS=--no-webstorage:
  - Vitest (order-editor.test.tsx, four focused cases): 4 expected failures, 43 skipped. The typo had no matches, a qualifying 51-page catalog was not loaded, an oversized catalog showed no error, and adding a product cleared the term.
  - Playwright (new-order.spec.ts, compact item card): 2 expected failures at 390 px, one per theme. Both cases reached the geometry assertion after the axe and horizontal-scroll checks. The subtotal label was at y=723 and the remove button started at y=746.
  - Strict OpenSpec validation passed after recording the 3,000-item ceiling and 300 ms debounce.
  - Supplemental shared UI Red: `pnpm exec vitest run src/shared/components/ui/__tests__/data-table.test.tsx src/shared/components/ui/__tests__/text-field.test.tsx -t 'compact mobile action|named clear action'` exited 1 with 2 expected assertion failures and 9 skipped. The action was in a separate card row and the clear button was absent.

## 3. Green and Refactor

- [x] 3.1 Implement against the recorded Red scenarios.
- [x] 3.2 Green on 2026-12-03, Node v26.13.1 with NODE_OPTIONS=--no-webstorage:
  - `pnpm exec vitest run src/features/orders/__tests__/order-editor.test.tsx src/features/orders/__tests__/orders-api.test.ts src/shared/components/ui/__tests__/data-table.test.tsx src/shared/components/ui/__tests__/text-field.test.tsx`: 69 passed across 4 files.
  - `pnpm exec playwright test e2e/new-order.spec.ts -g 'aligns the compact item card|builds a 10-item order'`: 3 passed in Chromium. Both 390 px themes passed axe and alignment checks. The ten-item draft survived a reload.
- [x] 3.3 Refactor on 2026-12-03. Validate page metadata before deduplicating the catalog and assign the inline action while preparing the mobile columns. Give the 51-line scenario a 15-second timeout because UI interactions and renders on a 50-line order can exceed 5 seconds under CI contention.
  - `pnpm exec vitest run src/features/orders/__tests__/order-editor.test.tsx src/features/orders/__tests__/orders-api.test.ts src/shared/components/ui/__tests__/data-table.test.tsx src/shared/components/ui/__tests__/text-field.test.tsx`: 69 passed across 4 files with the default Vitest worker configuration.

## 4. Verification

- [x] 4.1 Run format:check, verify, test:coverage, test:e2e, and build. Record date and actual results.

### Green gate runs on 2026-12-03

Local runtime: Node v26.13.1 with `NODE_OPTIONS=--no-webstorage`. The first concurrent `verify` and `test:coverage` runs reported test failures, including a 5-second timeout in the 51-line order case, and were stopped before emitting final totals. The reruns run sequentially with `VITEST_MAX_WORKERS=2`.

- `pnpm format:check` passed.
- `pnpm verify` passed on rerun: 527 tests across 64 files, eight OpenSpec items, and the skill checks.
- `pnpm test:coverage` passed on rerun: 527 tests across 64 files. Overall coverage: 97.94% statements, 93.56% branches, 97.07% functions, and 97.88% lines.
- `pnpm test:e2e` passed: 81 Chromium tests.
- `pnpm build` passed. Vite warned that the 563.58 kB minified JavaScript bundle exceeds its 500 kB warning threshold.

### Refactor gate runs on 2026-12-03

Ran the five gates sequentially with `VITEST_MAX_WORKERS` unset. The local runtime was Node v26.13.1 with `NODE_OPTIONS=--no-webstorage`. CI uses Node 22.

- `pnpm format:check` passed.
- `pnpm verify` passed: 527 tests across 64 files, including the 51-line scenario, eight OpenSpec items, and the skill checks.
- `pnpm test:coverage` passed: 527 tests across 64 files. Overall coverage: 97.84% statements, 93.41% branches, 97.07% functions, and 97.79% lines.
- `pnpm test:e2e` passed: 81 Chromium tests, including the 390 px card and axe checks in both themes.
- `pnpm build` passed. Vite warned that the 563.64 kB minified JavaScript bundle exceeds its 500 kB warning threshold.

## 5. Consolidation

- [x] 5.1 Write the [change summary](../../../docs/changes/adjust-order-screen.md) with test references and add the `in-progress` entry to the change index.
- [x] 5.2 Recheck the documentation with `pnpm format:check` and `pnpm verify`. Record the results below.

### Consolidation runs on 2026-12-03

Local runtime: Node v26.13.1 with `NODE_OPTIONS=--no-webstorage` and `VITEST_MAX_WORKERS` unset.

- `pnpm format:check` passed after adding the summary and index entry.
- First `pnpm verify` exited 1. Typecheck and lint passed. Vitest reported 526 passed and one failure across 64 files. The VENDEDOR draft-opening case in `src/app/routes/order-pages.test.tsx` reached the heading lookup timeout while the screen still showed its loading state. The command stopped at Vitest.
- Second `pnpm verify` exited 1. Typecheck and lint passed. Vitest reported 525 passed and two failures across 64 files. The VENDEDOR draft-opening case again timed out waiting for the heading. The salesperson's portfolio case in `src/app/routes/customer-pages.test.tsx` did not find the expected scope message in time.
- A focused `pnpm exec vitest run` of those two route tests passed both cases. The full `verify` result remains failed.
- `pnpm spec:validate` passed separately with eight items, and `pnpm skills:check` passed. Both commands ran separately because the failed full runs stopped at Vitest.

## 6. Catalog page limit (2026-12-04)

- [x] 6.1 Request count. Counted the requests of the Playwright order flow with a temporary log in the simulated API (not committed). Ten searches and ten additions fired one catalog load and one `PUT` per addition, with no repeated loads. With 60 products the catalog load was three `GET /produtos` requests. A 3,000-product catalog would fire 150 requests at 20 per page, more than the API's 100 requests per minute per address (back end `src/app/create-app.ts`).
- [x] 6.2 Spec: refuse catalogs that need more than 50 pages (1,000 products), the ADR-002 page limit. `openspec validate adjust-order-screen --strict` passed.
- [x] 6.3 Red, Node v22.23.5: `pnpm exec vitest run src/features/orders/__tests__/order-editor.test.tsx -t "fifty product pages"` exited 1. The 50-page case passed and the 1,001-product case failed as expected: the screen requested 102 pages instead of only page one.
- [x] 6.4 Green: the loader compares the derived page count with 50. `order-editor.test.tsx` and `orders-api.test.ts`: 58 passed. Refactor: nothing to change.
- [x] 6.5 ADR-002 extended to the product catalog.
- [x] 6.6 The TDD phases ran without a pause for confirmation, while Gabriel was away. Each phase is a separate commit so it can be reviewed or reverted on its own.

### Gate runs on 2026-12-04

Cloud runtime: Node v22.23.5, `VITEST_MAX_WORKERS` unset.

- `pnpm format:check` passed.
- `pnpm verify` passed four times in a row: 527 tests across 64 files each time, eight OpenSpec items, and the skill checks.
- `pnpm test:coverage` passed: 527 tests. Overall coverage: 97.84% statements, 93.41% branches, 97.07% functions, and 97.79% lines.
- `pnpm test:e2e` passed: 81 Chromium tests (the cloud's preinstalled Chromium, through a temporary config that only set its path).
- `pnpm build` passed. Vite warned that the 563.58 kB minified JavaScript bundle exceeds its 500 kB warning threshold.
- Intermittent `customer-pages` failure ("finds a client typed with mistakes"): not reproduced in 17 full runs on this branch and 11 on `develop`, including runs under CPU load and on a single CPU. "Comercial Escarpa S.A." is the first row of the unfiltered list, so the failure means the 300 ms debounced search had not been applied within the default one-second `waitFor`. That is a timing limit of the test from `develop`, not an ordering change: this branch's `DataTable` and `TextField` changes only apply when `mobileAction` or `clearAction` is passed, and the client screen passes neither.

## 7. Card dividers and quantity arrows (2026-12-04, PM request after PR #24)

- [x] 7.1 Spec: dividers above "Preço de tabela" and "Subtotal" in the phone card, and arrows that change an item's quantity by one (unavailable at 1 and at 9999). `openspec validate adjust-order-screen --strict` passed.
- [x] 7.2 Red, Node v22.23.5: `pnpm exec vitest run src/features/orders/__tests__/order-editor.test.tsx src/shared/components/ui/__tests__/data-table.test.tsx -t "arrows|divider"` exited 1 with 3 expected failures: no "Aumentar quantidade de …" button, no "Diminuir quantidade de …" button, and no divider marker in the card. `pnpm exec playwright test -g "aligns the compact item card"` failed in both themes: the pair above "Preço de tabela" had a 0 px top border.
- [x] 7.3 Green: `DataTable` takes `mobileDividerBefore` on a column, and each card pair is a subgrid row so the line spans the card. The quantity field draws its own arrows and hides the native ones. `src/features/orders` and `data-table.test.tsx`: 73 passed. `e2e/new-order.spec.ts`: 17 passed. Refactor: nothing to change.
- [x] 7.4 Visual check at 390 px in both themes, with Playwright screenshots of the card before and after pressing the up arrow.
- [x] 7.5 The TDD phases ran without a pause for confirmation; each phase is a separate commit.

### Gate runs on 2026-12-04 (night)

Cloud runtime: Node v22.23.5.

- `pnpm format:check` passed.
- `pnpm verify` passed three times in a row: 530 tests across 64 files, eight OpenSpec items, and the skill checks.
- `pnpm test:coverage` passed: 530 tests. Overall coverage: 97.85% statements, 93.23% branches, 97.09% functions, and 97.8% lines.
- `pnpm test:e2e` passed: 81 Chromium tests.
- `pnpm build` passed. Vite warned that the 564.88 kB minified JavaScript bundle exceeds its 500 kB warning threshold.

## 8. PM review (2026-12-05)

- [x] 8.1 Scenario "Catalog changes during the load" and four tests (a different total, a different page size, and a repeated product, each loaded again once) in `orders-api.test.ts`: one inconsistent load followed by a consistent one returns the 21 products after 4 requests; two inconsistent loads reject with "The active product catalog changed while it was loading." (the behavior already existed; the tests now pin it).
- [x] 8.2 ADR-002: the worst case is twice the page count for products (a repeated load, `retry: false`) and four times for clients (the repeated load and the query's `retry: 1`); the comment of `get-product-catalog.ts` says a repeated load at the limit uses the whole minute, and the limit is shared by salespeople behind the same network address.
- [x] 8.3 Quantity controls on the phone card as − and + buttons beside the field (shared secondary `Button`, 44 × 44 px): the 22 px arrows inside the field were below the 40 px touch target of `DESIGN.md`, and a missed tap saves a wrong quantity. Red: the 390 px e2e checking each control's box failed (width 28). A first version with the buttons on every screen made the desktop table scroll 62 px sideways at 1280 px (new e2e "the items table fits without scrolling sideways"); the desktop table now hides them and keeps the browser's arrows and the 96 px field, as before this change. Scenarios "Quantity controls as touch targets" and "Items table on a laptop". Green: `playwright test e2e/new-order.spec.ts` 18 passed; `order-editor.test.tsx` 48 passed.
- [x] 8.4 The unit tests of the − and + buttons use the phone card, where they show; the 1280 px e2e also checks that the table field keeps the browser's arrows. Gates, 2026-12-05: `pnpm format:check` passed; `pnpm verify` passed (534 tests, OpenSpec 8/8); `pnpm test:coverage` passed (534); `pnpm test:e2e` passed (82); `pnpm build` passed.
- [x] 8.5 Stacked on FRONT-17 (`feat/allOrdersForManagers`, with FRONT-05 and FRONT-06): merged it and resolved `docs/changes/README.md` (all rows kept), `orders-query.ts` (the catalog loader plus the order list filters type), `data-table.tsx` (`mobileAction` and `rowClassName` kept, the card keeps both classes), and `order-items-table.tsx`. FRONT-05 locks the quantity field while sending and after a send error; the − and + buttons now follow the same `disabled`. Scenario "Quantity controls while the items are locked"; Red: `expectItemsLocked` in `order-submission.test.tsx` checking the − and + buttons failed in 2 tests without the lock; Green: 4 passed.
- [x] 8.6 Review of the stacked merge: the results kept on screen after an addition stayed active while sending, so "Adicionar" could change an order in `ENVIANDO`. Red: "locks the search results while the submission runs" in `order-submission.test.tsx` failed ("Adicionar" enabled). Green: `product-search.tsx` passes `disabled` to each result's quantity and "Adicionar", and the editor's `add` refuses while locked. The MODIFIED "Product search" keeps the placeholder and the scenarios "Search by code or description", "Every product shown", and "Nothing found" (tested in `order-editor.test.tsx`), plus "Search results while the items are locked". `data-table.test.tsx` covers `rowClassName` on rows and cards.
- [x] 8.7 Gates after stacking on FRONT-17, 2026-12-05: `pnpm format:check` passed; `pnpm verify` passed (746 tests, OpenSpec 11/11); `pnpm test:coverage` passed (746); `pnpm test:e2e` passed (105); `pnpm build` passed. Test links of the change summary point to the current lines.
