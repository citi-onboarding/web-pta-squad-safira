## Context

The order screen uses a server-side literal product filter and the generic responsive DataTable. ADR-002 establishes the browser search pattern that the client list already uses.

## Goals / Non-Goals

Improve product discovery and mobile item entry using existing API and shared UI building blocks. No backend change or data migration is required.

## Decisions

- Follow ADR-002 and the customer portfolio pattern. Load the first unfiltered active-product page, refuse catalogs that need more than 50 pages after that first response, and load the remaining pages in parallel. Deduplicate by ID, retry an inconsistent snapshot once, and reject an incomplete snapshot. The current catalog has about 60 products (3 pages). Derive the page count from the reported total and page size. The limit is in pages, as in ADR-002, not in items: the API answers 20 products per page and limits each address to 100 requests per minute (`express-rate-limit` in the back end's `src/app/create-app.ts`), so 3,000 products would be 150 parallel requests and end in `429`. Fifty pages are 1,000 products. Decision recorded on 2026-12-04 in ADR-002.
- Keep the loader in `src/features/orders/api/` and cache the catalog in the authenticated TanStack Query client with a 60-second stale time, matching the customer list. Keep a 300 ms debounce before updating matches to match the customer search. Use Fuse.js on normalized descriptions with accent and case folding, all-token matching, and a threshold calibrated against relevant and irrelevant terms. Match ERP codes literally. Show at most eight suggestions and keep the refinement message based on the total local matches.
- Keep the desktop table. At 390 px, align Código, Produto and Un with their values, bring price, quantity and subtotal closer, and align Remover with subtotal. Compose from shared UI and give any new shared variation its own test. Preserve semantic tokens and accessible labels.
- PM request, 2026-12-04: dividers above "Preço de tabela" and "Subtotal" in the phone card, and visible up and down arrows in the item quantity. Phones never show the browser's own number arrows, so the screen draws its own buttons and hides the native ones. The shared `DataTable` gets an opt-in `mobileDividerBefore` column option; each label and value pair becomes a subgrid row so the divider spans the card. The remove control stays beside the subtotal, as decided on 2026-12-03. PM review, 2026-12-05: the first version put two 22 px arrows inside the field, below the 40 px touch target of `DESIGN.md` (and the 24 px minimum of WCAG 2.2, 2.5.8), where a missed tap would save a wrong quantity. On the phone card they became − and + buttons beside the field, the shared secondary `Button` at 44 × 44 px like "Remover"; at 390 px the group is about 180 px wide. On the desktop table the buttons are hidden and the field keeps the browser's own number arrows and its 96 px width: with the buttons the table scrolled 62 px sideways at 1280 px (measured with Playwright), and the 40 px rule of `DESIGN.md` is a phone rule.
- PM decision, 2026-12-03: adding or summing a product retains the search term and results. The clear control clears the search. The prototype clears on add. Keep the existing quantity-summed notice alongside the results.
- The merged add-new-order-screen change still owns the base orders requirements. Consolidate that base before syncing this delta.

## Risks / Trade-offs

The first search loads the bounded catalog. With 50 product pages and 50 customer pages opened in the same minute from one address, the portal would exceed the API's 100 requests per minute; today both lists have 3 pages. Long descriptions and input errors must wrap within the 390 px card in both themes.

## Migration Plan

Deploy the frontend normally.
