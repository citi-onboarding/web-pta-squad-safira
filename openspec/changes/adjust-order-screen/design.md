## Context

The order screen uses a server-side literal product filter and the generic responsive DataTable. ADR-002 establishes the browser search pattern that the client list already uses.

## Goals / Non-Goals

Improve product discovery and mobile item entry using existing API and shared UI building blocks. No backend change or data migration is required.

## Decisions

- Follow ADR-002 and the customer portfolio pattern. Load the first unfiltered active-product page, refuse catalogs over 3,000 products after that first response, and load the remaining pages in parallel. Deduplicate by ID, retry an inconsistent snapshot once, and reject an incomplete snapshot. The current catalog has about 60 products. ADR-002 sets an item budget: 3,000 items are 50 customer pages at 60 per page and 150 product pages at 20 per page. Derive the page count from the reported total and page size.
- Keep the loader in `src/features/orders/api/` and cache the catalog in the authenticated TanStack Query client with a 60-second stale time, matching the customer list. Keep a 300 ms debounce before updating matches to match the customer search. Use Fuse.js on normalized descriptions with accent and case folding, all-token matching, and a threshold calibrated against relevant and irrelevant terms. Match ERP codes literally. Show at most eight suggestions and keep the refinement message based on the total local matches.
- Keep the desktop table. At 390 px, align Código, Produto and Un with their values, bring price, quantity and subtotal closer, and align Remover with subtotal. Compose from shared UI and give any new shared variation its own test. Preserve semantic tokens and accessible labels.
- PM decision, 2026-12-03: adding or summing a product retains the search term and results. The clear control clears the search. The prototype clears on add. Keep the existing quantity-summed notice alongside the results.
- The merged add-new-order-screen change still owns the base orders requirements. Consolidate that base before syncing this delta.

## Risks / Trade-offs

The first search loads the bounded catalog. Long descriptions and input errors must wrap within the 390 px card in both themes.

## Migration Plan

Deploy the frontend normally.
