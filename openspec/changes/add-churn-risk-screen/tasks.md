## 1. SDD

- [x] 1.1 Read the S3T05 card, the prototype screen "Clientes em risco", DESIGN.md and the backend contract at `948f349` (and PR #53 for the contact rule).
- [x] 1.2 Write the proposal, the `churn-risk` spec, the `auth` and `customers` deltas and the design, and validate the change in strict mode.

## 2. Red

- [x] 2.1 Developer writes the tests before the code: schemas and API functions (list, contact, problem codes), the shared risk chip, the page (content per role, deadline and contact states, filters in the address, states, contact record and its answers), the menu, and the profile risk card. Use MSW only for HTTP.
- [x] 2.2 Add Playwright + axe tests for the page and the profile risk card, in both themes, at desktop and 390 px.
- [x] 2.3 Run the new tests and confirm they fail for the expected reason.

## 3. Green

- [x] 3.1 Add the shared risk chip and its DESIGN.md row.
- [x] 3.2 Add `features/churn-risk`: schemas, `getChurnRiskList`, `recordChurnRiskContact`, query options, the list, the filters and the contact dialog.
- [x] 3.3 Add the route, the menu entries and the page in `src/app`.
- [x] 3.4 Add `risco` to the profile schema and fill the profile risk card.
- [x] 3.5 Run the focused tests until they pass.

## 4. Refactor

- [x] 4.1 Review names, messages, query keys and component boundaries; run the focused tests again. Renamed the filter type to `ChurnRiskListFilters` (it collided with the filter component), moved the notice choice into the messages, and read API date-times with `apiTimestamp`.

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (817 tests), `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e` (120 passed).
- [x] 5.2 Take the screenshots (desktop and 390 px, light and dark) for the pull request.
- [x] 5.3 Write `docs/changes/add-churn-risk-screen.md` and evaluate an ADR (not needed: local and reversible).
- [ ] 5.4 Verify the page against the deployed backend after PR #53 reaches `develop`.

## 6. PM reviews (08/12 and 09/12) and question 20

- [x] 6.1 Merge `develop` (sales dashboard, ERP sync log and users screens) and keep both menus.
- [x] 6.2 Update the specs: result and next action, 2 business days, the salesperson records, filters outside the data, offline, profile lookup without the segment, refusal message in the profile, navigation origin key, the dashboard link.
- [x] 6.3 Red: schema and API body, the late read of the list, the dialog fields and validation, the texts, the focus, the refusals in the profile, the filters while loading and after a failure, offline, the origin in another letter case, the dashboard link, the salesperson's block recording.
- [x] 6.4 Green: `useContactRecording`, `ContactDialog` with "Resultado" and "Próxima ação", `TextAreaField`, `Modal.onCloseFocus`, `cancelQueries` before `setQueriesData`, the profile reading the unfiltered list, `navigation-origin.ts`, `FIGURE` in `src/shared/lib/figure.ts`, `CHURN_RISK_PATH` in the router and the block.
- [x] 6.5 Run the gates and the full e2e suite; update `docs/changes/add-churn-risk-screen.md`.

## 7. PM review of 09/12 (third round) and the rest of the S3T05 card

- [x] 7.1 SDD: update the `churn-risk` and `customers` deltas (column "Faixa", "Só com contato atrasado", pages of 25, stale calculation warning, refusals that keep the dialog closing at once, a list on its first read, the profile message kept with a low band or no risk), the proposal (no item left for the PM; `/clientes-em-risco` by PM decision; double origin for another task) and the design; validate in strict mode.
- [x] 7.2 Red: developer writes the tests first: the profile refusal re-read with `faixa: "BAIXO"` and `risco: null` (message and focus kept), the dialog closing while the lists are read again, a list on its first read finishing after a contact, `ContactState` compact variant, `//host` refused as origin, the "Faixa" column, the late filter (address, browser only, not in the request nor the key, empty message), pages of 25 (26+ items, page out of range, filter back to page 1, filtered count), the stale warning with the fake clock (7 days no, 8 days yes), the shared path in the menus; e2e updated. Run them and confirm they fail for the expected reason.
- [x] 7.3 Green: `void invalidateQueries` on refusal; refetch the lists without data after `setQueriesData`; `ProfileContact` mounted for every risk (list read only for high and medium); `CHURN_RISK_PATH` in `src/shared/lib/app-paths.ts`; origin starting with `//` refused; column "Faixa"; address with `atrasado` and `pagina`; paging; stale warning; `ContactState` with the compact variant and the button inside; `useContactRecording` in `lib/` with `ContactRecording`.
- [x] 7.4 Refactor: align the comment of the list query (`staleTime` 0, the profile 60 s), remove unused exports, move the late filter and the paging to `visibleClients`, extract the checkbox to the shared `CheckboxField` (with its test and a DESIGN.md row), review comments; run the focused tests.
- [x] 7.5 Make `order-editor.test.tsx` "refuses a 51st line…" pass under `pnpm test:coverage` without changing what it checks: its 1 s wait for the search results expired while 50 rows re-rendered on each typed key; the term is now pasted and the wait for the results is 5 s. The same pasting holds the contact dialog tests of `churn-risk-page.test.tsx` under the default 5 s limit.
- [ ] 7.6 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`; update `docs/changes/add-churn-risk-screen.md`. Open: everything passes except `pnpm test:coverage`, with 3 pre-existing failures of the client search in `customer-pages.test.tsx` (a race of the 300 ms debounce in `customer-search.tsx`); the fix goes in a separate pull request from `develop` (decision of 09/12/2026). Close this task once that pull request is merged here and the coverage passes.
