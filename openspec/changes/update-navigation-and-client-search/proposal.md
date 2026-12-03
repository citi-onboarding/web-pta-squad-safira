## Why

The squad manager reviewed the first version of the portal on 02/12/2026 and asked for three changes, to be taken as the standard from now on:

- On a long page, "Sair" is only reached by scrolling, because the whole page scrolls with the menu. The menu must stay in place and only the content must scroll.
- The client list says "Mostrando 60 de 122. Refine a busca." and offers no way to reach the other 62 clients. Lists need pages.
- The client search only finds a client when the term is typed exactly: one wrong letter and nothing is listed. She asked for a search that tolerates typing mistakes, with the Fuse.js library.

The system has 122 clients today: the 120 of the DistriLux spreadsheet synchronized from the ERP plus the 2 example clients of the back-end seed (C9001 and C9002), several of them with almost the same name (four "Ventania", three "Coqueiral"), so the search must tolerate mistakes in the name while still telling the clients apart by their code and CNPJ.

## What Changes

- From tablet width up, the header and the side menu stay in place and only the content scrolls, so "Sair" is always visible. Opening another page shows it from the top. On a 390 px phone the header scrolls away with the content and only the bar with the menu select and "Sair" stays at the top, so "Sair" is always in view without taking much of a small screen.
- A pagination standard for every list that may not fit one page: 25 items per page, "Anterior", page numbers with the current one marked, "Próxima", the page kept in the address, usable by keyboard and screen readers, and a compact form on the phone. `DESIGN.md` records it as the rule for new lists.
- The client list loads the whole portfolio the API returns (all its pages) once, then searches and pages in the browser, without a request per term. Partial portfolios are never shown: if one page fails, the error state with "Tentar de novo" is shown.
- The client search tolerates typing mistakes, missing accents, letter case and word order in the company name, and lists the closest names first. Code and CNPJ keep matching exactly (CNPJ with or without punctuation, from 3 digits), because an approximate CNPJ could point to the wrong company.
- The "Mostrando N de T. Refine a busca." message is replaced by the pages. Coming back from a client profile returns to the same term and page.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customers`: tolerant search, whole-portfolio loading and pages of 25 clients, written as additions. Change `add-customer-list-and-profile` was archived on `develop` (PR #20) before this one merged, so the requirements it left in `openspec/specs/customers/spec.md` that this change supersedes are modified here: "Client list on opening" (the salesperson count is the clients that match), "Search while typing" (no request per term) and "Client list states" (no loading per search and no "Mostrando N de T. Refine a busca.").
- `design-system`: the menu always in view and the pagination standard, written as additions to the spec archived from `add-design-system`.

## Impact

- Business: salespeople find the client even with a typing mistake and reach every client of the portfolio; "Sair" is always at hand.
- Security: none. The server still decides the portfolio from the session (RN-08); the browser only searches the clients it already received. No new secret, no new endpoint.
- API contract: none. The portal keeps using `GET /clientes` with `pagina`, now asking for every page of the portfolio instead of only the first one (3 requests of 60 for the 122 clients of the system today). The back end is not changed.
- Performance: one load of the portfolio when the list opens (about 30 kB of JSON today), then search and paging without requests. If the portfolio grows to thousands of clients, the search must move to the server (recorded in the design risks).
- Dependency: `fuse.js` 7.5.0 (Apache-2.0, no dependencies of its own).
- Documentation: `DESIGN.md` (application shell and pagination), an ADR for the search in the browser and the pagination standard, and `docs/changes/`.

### In scope

- The signed-in layout (`AppShell`), a shared pagination component, the client list, search and back link, the role of the API call for the list, unit tests with MSW, and Playwright + axe tests at desktop and 390 px.

### Out of scope

- Any change to the back end or to the API contract.
- Highlighting the matched letters in the results.
- Other lists: none exists yet with more than one page; new ones (orders, finance queue, products in FRONT-04) follow the standard when they are built.
- Sorting the list by a column.
