## Context

The squad manager's review of 02/12/2026 asked for a menu that stays in view, pages in lists (as the standard), and a client search that tolerates typing mistakes with Fuse.js. Today:

- `AppShell` lets the whole window scroll; "Sair" sits at the end of the side menu (`md:mt-auto`), below the fold on long pages. The router has no scroll restoration, so a new page opens at the scroll position of the previous one.
- `getCustomers` asks `GET /clientes` for page 1 only and the API filters with "contains" on the company name and code, and on the CNPJ digits. One wrong letter returns nothing. Past 60 matches the list asks the person to refine the search.
- The API pages by 60 (`CUSTOMER_PAGE_SIZE`) and already accepts `pagina`. The system has 122 clients (120 from the ERP, 2 from the back-end seed); several names are almost equal, and only the CNPJ identifies a client safely.

## Goals / Non-Goals

**Goals:** "Sair" always visible from tablet width up; one pagination for every list; a client search that tolerates typing mistakes without hiding the exact code and CNPJ matches; no back-end change.

**Non-Goals:** server-side fuzzy search; highlighting matched letters; sorting by column; paging lists that do not exist yet.

## Decisions

### D1. Sticky header and menu, window scroll

From `md` (768 px) up, the header is `sticky top-0` and the side menu is `sticky` below it with the height of the rest of the viewport (`top-16`, `h-[calc(100dvh-4rem)]`, its own scroll if a role ever has many entries). The window keeps scrolling; visually only the content moves. A `ScrollRestoration` in the signed-in layout opens each new page at its top and restores the position on browser back. Below `md` only the bar with the menu select and "Sair" is sticky (`top-0`, about 69 px of an 844 px screen): the header with the logo and the name scrolls away. Fixing both would take about a sixth of the screen; fixing nothing made the developer scroll back to the top to sign out (found in her check of 02/12/2026). `scroll-padding-top` keeps the focused element below the bar on the phone and below the header from `md`.

- Rejected: a fixed-height shell with `overflow-y-auto` on `<main>`. Same look, but the browser loses its own scroll restoration, Page Down and Space only work after clicking the content, axe asks the scroll region to be focusable, and the page scroll the end-to-end tests rely on changes.

### D2. Whole portfolio in the browser

`getCustomerPortfolio` asks for page 1, reads `total` and `tamanhoPagina`, then asks for the other pages in parallel and joins the items, removing repeated ids (a synchronization between two requests could move a client from one page to another). Any failed page fails the whole query: a partial list would read as "client not found". A synchronization can also remove or add a client between two requests, so another one shifts out of every page: when the pages do not add up to the `total` (or report different totals), the load is done again once, and fails if it still does not add up. More than 50 pages (3,000 clients, 25 times today) is refused after the first request with its own message and no "Tentar de novo", instead of firing hundreds of requests: past that the search belongs on the server. A reload that fails while a list is on the screen keeps the list; the error state is only for a list that never loaded. The query key is `["customers", "portfolio"]`; the term and the page are not part of it, so typing and paging never ask the API again. The session filter of the server (RN-08) still decides which clients arrive.

- Rejected: a new endpoint or a larger page size in the API. Changes the contract and the back-end repository, for the same result.
- Rejected: Fuse.js in the back end. Keeps one page per request, but the squad manager asked for the search in the front, it needs a back-end pull request, and Fuse would still load the whole portfolio in memory on the server.
- Rejected: PostgreSQL `pg_trgm`. Best answer at scale, but a database extension and a back-end change for 122 clients.

### D3. Matching rules

`createCustomerSearch(customers)` in `features/customers/lib` builds the index once and returns a function of the term:

1. Trim the term. Empty: every client in company name order (Portuguese collation, like the API).
2. A term that looks like a code (one or two letters and digits, `/^[a-z]{1,2}\d+$/i`): only clients whose code contains it, ignoring case.
3. A term made only of digits and `.`, `/`, `-`, with at least one digit: the clients whose code contains the digits and, from 3 digits, those whose CNPJ digits contain them ("0059" finds C0059).
4. A term without letters or digits ("-", "/"): no client.
5. Otherwise: the names that contain the term as typed (accents and case ignored) in name order, then Fuse.js over `razaoSocial` only, closest first: `ignoreDiacritics`, `ignoreLocation` (the word may be anywhere in the name), `useTokenSearch` with `tokenMatch: "all"` (each word is matched on its own, so the order does not matter and every word must be found, narrowing the list) and `threshold` 0.35. The term and the names are compared after removing accents and letter case and writing "S.A.", "S/A" and "SA" one way, so "S.A." is not split into the words "s" and "a". The values were tuned against the 122 clients of the tests: `threshold` 0.4 listed 25 clients for "peroa" (Peroba with a missing letter) where 0.35 lists one; `tokenMatch: "any"` listed 41 clients for "elétrica bom retiro" where "all" lists one. With "all", "laranjal ltda" lists only the Ltda, so the spec scenario "Closest names first" became "Each word narrows the list".

The Fuse index is built once per loaded portfolio (`useMemo`). Code and CNPJ never go through Fuse, so a wrong digit never lists another company (dossier: several clients differ only by "Ltda"/"ME").

### D4. Pagination

- `paginate(items, page, size)` in `shared/lib` returns the slice, the clamped page, the page count and the positions shown; invalid page numbers go to 1, numbers after the last go to the last.
- `Pagination` in `shared/components/ui`: `<nav aria-label="Paginação">` with real links (`<Link>`, so pages can be opened in a new tab and keep the address), the current page with `aria-current="page"`, "Anterior"/"Próxima" rendered as disabled text at the ends, and the 1 … 9 10 11 … 20 window from 8 pages. Below `md` it shows "Anterior", "Página 2 de 5", "Próxima". It receives a function that builds the address of a page, so it does not know about clients.
- Page size 25 (chosen by the developer on 02/12/2026: about one or two laptop screens; 60 rows made the pagination far below). A constant in the customers feature.
- The page lives in the address (`?busca=…&pagina=2`); a new term removes `pagina`. The list sends `busca` and `pagina` to the profile in the navigation state, so "← Clientes" rebuilds the same address.
- No range text ("Mostrando 26–50 de 122"): the developer removed it on 02/12/2026 after seeing the screen; the marked page already says where the person is.
- After a page change the list moves to its top (D1's scroll restoration does it, since each page is a new address) and the focus goes to the scope text at the top of the list, which carries "Página 2 de 5" for screen readers only, so they hear where they are. A new term does not move the focus out of the field.

### D5. Search pause

The 300 ms pause before searching stays: the search is local now, but each term still rewrites the address, and the pause keeps the history and the rendering calm while typing.

### D6. Dependency

`fuse.js` 7.5.0: Apache-2.0, no dependencies, ships its own types, about 9 kB gzipped. Used only by the customers feature; the product search of FRONT-04 can reuse the same matching approach.

### D7. Architecture record

The choice of searching and paging in the browser after loading the whole portfolio is cross-cutting (it sets the pattern for orders and products) and has a clear limit, so it gets ADR-002, written in Consolidation.

## Risks / Trade-offs

- [The portfolio grows to thousands of clients] → Loading it whole on every opening gets slow. Today it is 122 clients (about 30 kB). Past a few thousand, move the matching to the server (D2 alternatives). Recorded in ADR-002.
- [A fuzzy search returns more clients than "contains"] → Closest names first, and the code and CNPJ columns stay visible to tell homonyms apart.
- [Two lists in the browser and the server could disagree] → The server still decides the portfolio; the browser only filters what it received.
- [Base specs archived during the review] → `add-customer-list-and-profile` and `add-design-system` were archived on `develop` (PR #20) while this change was open. The `customers` delta modifies "Client list on opening", "Search while typing" and "Client list states", so archiving it removes the request per term and "Mostrando N de T. Refine a busca." from `openspec/specs/customers/spec.md`; the `design-system` delta only adds requirements.

## Migration Plan

Front end only: no data, no API change. Rollback is reverting the pull request.
