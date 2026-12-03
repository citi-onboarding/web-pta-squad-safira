---
change_id: update-navigation-and-client-search
date: 2026-12-02
status: in-progress # in-progress | shipped | deprecated
owners: [Beatriz]
tags: [navigation, customers, pagination, search, accessibility]
related_adrs: [ADR-002]
openspec_change: openspec/changes/update-navigation-and-client-search/
---

# Menu always in view, pages of 25 and a client search that tolerates typing mistakes

## Objective

Answer the squad manager's review of 02/12/2026: "Sair" reachable without scrolling, a way to reach every client beyond the first 60, and a client search that still finds the client after a typing mistake (Fuse.js), with the pagination as the standard for every list.

## Change made

- `AppShell`: from `md` (768 px) the header is `sticky top-0` and the side menu `sticky` below it with the height of the rest of the window; below `md` only the bar with the menu select and "Sair" is sticky, and the header scrolls away. `ScrollRestoration` opens each new page at its top and restores the position on browser back. `globals.css` sets `scroll-padding-top` from `md`, so the element reached with Tab or Shift+Tab stops below the header.
- `getCustomerPortfolio` (replaces `getCustomers`): asks `GET /clientes` for page 1, then the other pages in parallel; joins them without repeated ids; any failed page fails the load; pages that do not add up to the total are loaded again once (`PortfolioChangedError` if they still do not); more than 50 pages is refused after the first request (`PortfolioTooLargeError`, its own message, no "Tentar de novo"). A failed reload keeps the list already on the screen. Query key `["customers", "portfolio"]`.
- `createCustomerSearch` (`features/customers/lib`): empty term → name order (`Intl.Collator("pt-BR")`); a code (`c0059`) → codes that contain it; only digits and CNPJ punctuation → codes, and CNPJs from 3 digits, that contain the digits; punctuation alone → nobody; "S.A.", "S/A" and "SA" written one way; otherwise names that contain the term (accents and case ignored) first, then Fuse.js over the company name (`ignoreDiacritics`, `ignoreLocation`, `useTokenSearch` with `tokenMatch: "all"`, `threshold` 0.35).
- `paginate` and `parsePage` (`shared/lib/paginate.ts`) and the `Pagination` component (`shared/components/ui/pagination.tsx`).
- `CustomerSearch` follows the address term when it changes from outside the field (menu, browser back) and keeps a term typed just before a page change.
- `ErrorState`: `onRetry` is optional, for errors a new try cannot fix.
- Client list: 25 per page (`CUSTOMERS_PER_PAGE`), term and page in the address (`customerListAddress`), the profile receives both and "← Clientes" returns to them; the "Refine a busca" message is gone; the scope text tells screen readers the page and receives the focus after a page change.
- `DESIGN.md`: application shell, phone and the Pagination component; one Do's and Don'ts line.
- Dependency: `fuse.js` 7.5.0.

## Resulting behavior

- At 768 px or more the header, the menu entries and "Sair" stay in view while the content scrolls; at 390 px the header scrolls away and the bar with the menu select and "Sair" stays at the top.
- A new page opens at its top; browser back returns to where the person was; the keyboard focus never ends under the header.
- "Clientes" shows 25 clients per page, in name order, with "Anterior", the pages ("1 … 9 10 11 … 20" past 7) and "Próxima"; on the phone "Anterior · Página 2 de 5 · Próxima". The page is in the address.
- "comercal jacana" lists "Comercial Jaçanã Ltda" first; "eletrica ventani" lists only "Elétrica Ventania ME"; "laranjal ltda" lists only the Ltda; a CNPJ with one wrong digit lists nothing.
- Typing and changing pages do not ask the API again nor show the loading state; if one page of the portfolio fails, the error with "Tentar de novo" is shown and no partial list.

## Impact

- No change to the API or to the back end; requests per opening of the list: 3 today (122 clients, pages of 60).
- The list can be up to 60 s (`staleTime`) behind the server while the page stays open.
- Past 3,000 clients the list refuses to load; the search then has to move to the server (ADR-002).
- Bundle: Fuse.js adds about 9 kB gzipped; Vite already warns that the main chunk is above 500 kB (543 kB after this change).
- When `add-customer-list-and-profile` and `add-design-system` are archived, their scenarios about a request per term and "Mostrando N de T. Refine a busca." must give way to this change's requirements.

## Validations executed

- Red: 66 tests failed for the expected reason (stubs with the old behavior); the other 351 passed.
- Review before the pull request (`citi-review-change` and `/code-review`): 18 new tests failed for the expected reason before the fixes (browser back, a term typed before a page change, a failed reload, a portfolio too large, missing clients between pages, punctuation alone, "S.A.", `ErrorState` without retry, `paginate` without positions).
- `pnpm test`: 56 files, 437 tests passed. `pnpm test:coverage`: 98.58 % statements, 93.34 % branches.
- `pnpm verify` (typecheck, lint, tests, `openspec validate --all --strict`: 5 passed, skills check): passed.
- `pnpm format:check`: passed. `pnpm build`: built.
- `npx @google/design.md lint DESIGN.md` (0.4.0): 0 errors, 0 warnings.
- `pnpm test:e2e` (Chrome): 64 passed, including the new `e2e/navigation-and-search.spec.ts`: "Sair" in view at the end of the list at 1280 × 720, a new page from its top, browser back position, focus below the header with Shift+Tab (failed before the `scroll-padding-top` fix: the row ended 19.5 px from the top, under the 64 px header), pages and a search with mistakes, page 2 with axe at laptop, tablet and phone in both themes, the compact phone pagination, the pagination with the keyboard, a profile opened from the end of the list shown from its top, browser back between pages, and on the phone "Sair" in view after scrolling and the focus below the menu bar (the "Sair" test failed before the phone bar was made sticky).
- Manual check with the back end running: see the pull request.

## Related artifacts

- Proposal: `openspec/changes/update-navigation-and-client-search/proposal.md`
- Design: `openspec/changes/update-navigation-and-client-search/design.md`
- Specifications: `openspec/changes/update-navigation-and-client-search/specs/customers/spec.md`, `openspec/changes/update-navigation-and-client-search/specs/design-system/spec.md`
- Tasks: `openspec/changes/update-navigation-and-client-search/tasks.md`
- ADR: `docs/adr/ADR-002-list-search-and-pages-in-the-browser.md`

## Usage

- A new list: load it whole (as `getCustomerPortfolio` does), filter it, then `paginate(items, parsePage(searchParams.get("pagina")), 25)` and render `<Pagination page pageCount hrefFor />` below it; a new term drops `pagina` from the address.

## Implementation notes

- jsdom does not scroll: `src/shared/testing/setup.ts` replaces `window.scrollTo` with a no-op, and the sticky layout is checked by its classes in unit tests and in a real browser by Playwright.
- The tests use 122 invented clients (`portfolio-test-data.ts`) with the shape of the system's portfolio: no real client name or CNPJ goes into the repository (squad rule). `tokenMatch: "any"` listed 41 clients for "elétrica bom retiro"; `threshold` 0.4 listed 25 for "peroa".
- Known limit: the other pages are asked for all at once; with 50 pages and the default retry this reaches about 100 requests, which the size limit keeps far from the portfolio of today (3 requests).
- The range text ("Mostrando 26–50 de 122") was built and then removed by the developer after seeing the screen.
- The phrase "Clientes de todas as carteiras." stays as in the prototype; the developer will ask the squad manager about it.
