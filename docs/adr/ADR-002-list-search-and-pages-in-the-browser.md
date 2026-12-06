---
title: ADR-002
status: proposed
date: 2026-12-02
owners: [Beatriz, Gabriel]
tags: [front-end, search, pagination]
supersedes: null
superseded_by: null
---

# ADR-002: Search and pages of lists in the browser, after loading the whole list once

## Context

On 02/12/2026 the squad manager asked for a client search that tolerates typing mistakes, with the Fuse.js library, and for pages in every list that may not fit one screen, as the standard from now on. The API (`GET /clientes`, BACK-05) filters with "contains" and returns pages of 60; one wrong letter returns nothing, and the portal only showed the first page ("Mostrando 60 de 122. Refine a busca."). The system has 122 clients today (120 from the ERP, 2 from the back-end seed). The same need will come back for the orders, the finance queue and the products of FRONT-04.

On 03/12/2026 the squad manager asked for the same typo-tolerant search in the product search of the order screen (FRONT-04 adjustments). `GET /produtos` (BACK-06) also filters with "contains", but returns pages of 20, not 60. The catalog has 60 active products today (3 pages). The API limits each address to 100 requests per minute (`express-rate-limit` in the back end's `src/app/create-app.ts`).

## Decision

For lists of up to a few thousand items, the portal loads the whole list once and searches and pages it in the browser.

- The list is loaded through the existing paged endpoint: the first page, then the others in parallel, joined and without repeated ids. A failed page fails the whole load, so a partial list is never shown as if it were complete.
- More than 50 API pages is refused with an error after the first request instead of firing hundreds of requests; that is the point where the search must move to the server. The limit is in pages, because the request count is what the API limits: 3,000 clients at 60 per page, 1,000 products at 20 per page.
- The product catalog of the order screen follows the same rules: loaded once, without the search term, with the page count derived from the reported total and page size. ERP codes are matched literally and descriptions with Fuse.js.
- The search uses Fuse.js (Apache-2.0, no dependencies) only on free text such as the company name, with accents ignored and every word required. Identifiers (codes, CNPJ) are matched exactly, never approximately, because similar names in this portfolio differ only by them.
- Pages use `paginate` (`src/shared/lib/paginate.ts`) and the `Pagination` component (`src/shared/components/ui/pagination.tsx`): 25 items per page, the page in the address (`?pagina=`), the rules in `DESIGN.md` ("Pagination").
- The server keeps deciding what each person may see (RN-08); the browser only filters what it received.

## Consequences

### Positive

- Search and page changes answer at once, without a request per keystroke, and tolerate typing mistakes.
- No change to the API contract or to the back end; the manager app and other consumers of `GET /clientes` are not affected.
- One pagination for every list, with the page in the address.

### Negative

- Opening a list downloads it whole (about 30 kB for 122 clients today) and costs one request per API page. The first product search of a session costs 3 requests today.
- Both lists together can reach 100 requests, the API's limit per minute per address: 50 client pages and 50 product pages opened in the same minute would get `429`. A load whose pages disagree is repeated once, so in the worst case the product catalog (`retry: false`) makes twice its page count, and the client portfolio, whose query keeps the default `retry: 1`, four times: at the 50-page limit one list alone reaches or passes 100. The limit is per address, so salespeople behind the same network share it. Today each list needs 3 pages.
- The approach has a size limit: past 50 pages (about 3,000 clients or 1,000 products) the portal refuses the load and the search must be moved to the server (for example Fuse.js in the API, or PostgreSQL `pg_trgm`).
- A list loaded once can be up to the query's `staleTime` (60 s) behind the server; it reloads in the background when the page opens again after that.

## Alternatives considered

### Fuse.js in the back end

Keeps one page per request, but the squad manager asked for the search in the front end, it needs a back-end pull request, and the server would still load the whole portfolio in memory for each search.

### A new endpoint or a larger page size

Changes the API contract and the back-end repository for the same result as loading the existing pages.

### PostgreSQL `pg_trgm`

The best answer at scale, but a database extension and a back-end change for 122 clients. It is the path when the limit above is reached.

## References

- OpenSpec change: `openspec/changes/update-navigation-and-client-search/`
- OpenSpec change for the product catalog: `openspec/changes/adjust-order-screen/`
- Change summary for the product catalog: `docs/changes/adjust-order-screen.md`
- Change summary: `docs/changes/update-navigation-and-client-search.md`
- `DESIGN.md`, "Pagination" and "Application shell"
