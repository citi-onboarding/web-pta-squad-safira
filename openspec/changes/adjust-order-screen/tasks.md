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
