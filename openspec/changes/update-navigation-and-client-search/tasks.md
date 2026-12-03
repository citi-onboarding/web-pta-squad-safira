# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `customers` and `design-system` specs, and the design.
- [x] 1.2 Run `openspec validate update-navigation-and-client-search --strict` and get the developer's confirmation.

## 2. Red

- [x] 2.1 Install `fuse.js` 7.5.0.
- [x] 2.2 Developer writes tests for `paginate` (slice, range, page count, page 0, text, after the last).
- [x] 2.3 Developer writes tests for `getCustomerPortfolio` with MSW: one page, three pages joined, repeated ids removed, one failed page fails the whole load.
- [x] 2.4 Developer writes tests for `searchCustomers` with the 122 clients of the system (120 from the spreadsheet, 2 from the seed): typing mistakes, accents, word order, closest first, code, CNPJ with and without punctuation, wrong CNPJ digit, nothing close, empty term in name order.
- [x] 2.5 Developer writes component tests for `Pagination`: current page, ends, window with "…", links to each page, compact phone text, navigation name.
- [x] 2.6 Developer writes page tests for the client list: pages of 25, range, no pagination up to 25, new term back to page 1, page out of range, back from a profile keeps term and page, no request per term, failed page shows the error, scope text counts the matches.
- [x] 2.7 Developer writes tests for `AppShell`: header and menu sticky from `md`, not below it, scroll restoration present.
- [x] 2.8 Run the tests and confirm that they fail for the expected reason.

## 3. Green

- [x] 3.1 Implement `paginate` in `src/shared/lib`.
- [x] 3.2 Implement `getCustomerPortfolio` and its query options; remove the first-page-only call. Refuse a portfolio of more than 50 API pages (test first).
- [x] 3.3 Implement `searchCustomers` with Fuse.js and tune the threshold against the tests; record the tuning in the design and turn the scenario "Closest names first" into "Each word narrows the list".
- [x] 3.4 Implement `Pagination` in `src/shared/components/ui`.
- [x] 3.5 Update `CustomersPage`, `CustomerList` and `CustomerPage` (address, range, back link).
- [x] 3.6 Make the header and menu sticky and add scroll restoration in `AppShell`.
- [x] 3.7 Run the tests until they pass.
- [x] 3.8 Remove the range text after the developer's check of the screen: tests and specs first, then the list; the focus goes to the scope text, which tells screen readers the page.

## 4. Refactor

- [x] 4.1 Run the `distrilux-ui` skill once and fix what it reports; review names and comments; tests stay green.

## 5. Consolidation

- [x] 5.0 Keep the keyboard focus below the sticky header (found by the `distrilux-ui` review): Playwright test first (the row ended under the header), then `scroll-padding-top` from `md` in `globals.css`.
- [x] 5.1 Developer writes Playwright + axe tests: "Sair" visible after scrolling at 1280 × 720, new page from the top, browser back position, pages and search with a typing mistake, and the 390 px width.
- [x] 5.2 Update `DESIGN.md`: application shell (sticky header and menu from tablet width) and the Pagination component as the rule for lists.
- [x] 5.3 Write ADR-002 (search and pages in the browser, and its limit) and add it to the ADR index.
- [x] 5.4 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`.
- [x] 5.11 Keep the bar with the menu select and "Sair" in place on the phone (found in the check by hand: "Sair" disappeared after scrolling): spec and tests first, then `AppShell`, `globals.css`, `DESIGN.md` and the design.
- [ ] 5.5 Check by hand with the back end running: menu on a long page, the five pages, searches with mistakes, a profile and back, and 390 px.
- [x] 5.6 Write `docs/changes/update-navigation-and-client-search.md` (the index of `docs/changes/README.md` is updated after merge).
- [ ] 5.7 Note in the pull request that, when archiving, the `customers` request per term and "Refine a busca" leave the `add-customer-list-and-profile` spec.
- [x] 5.8 Run `citi-review-change` and `/code-review` and fix what they find, test first.
- [x] 5.9 Replace the client names and CNPJs taken from the DistriLux spreadsheet with invented ones in tests, specs and docs, and rewrite the branch's local commits before the first push (squad rule: no real client data in the repository).
- [x] 5.10 Review fixes, tests first: the field follows the address on browser back and keeps a term typed before a page change; punctuation alone finds nobody; "S.A." written one way; pages that do not add up load again once; a failed reload keeps the list; a portfolio too large has its own message without "Tentar de novo"; `paginate` without positions; keyboard, profile-from-top and back-between-pages browser tests; the missing scenarios; a note in the FRONT-03 change summary.
