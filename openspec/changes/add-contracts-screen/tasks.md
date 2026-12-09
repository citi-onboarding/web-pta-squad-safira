## 1. SDD

- [x] 1.1 Read the task (S3T09, FRONT-09), the contracts contract on back end `develop` (`088715e`, after PR #62), the seed of S3T01, `DESIGN.md`, and the `auth` and `customers` specs.
- [x] 1.2 Write the proposal, the `contracts` and `auth` deltas, and the design.
- [x] 1.3 Run `pnpm exec openspec validate add-contracts-screen --strict`.

## 2. Red

- [x] 2.1 Write the tests before any production code: the API and the schemas (list, create, errors), the four statuses with their chips and blocking texts, the server's order, the tags, the filter with counts and the address, pages, states, the legend, the triage action, access by role and the menu, the deadline preview with and without automatic renewal, the lead time (starts at 30, refuses 29, sends 60), the form checks, the body (no `dataLimiteAviso`, optional fields left out, cents), each save error, saving and returning to the list, and discarding with confirmation.
- [x] 2.2 Run the new tests and confirm they fail for the expected reason. Result: 7 files fail; the contracts files cannot resolve the modules that do not exist yet, the status chip has no contract status (`CHIPS[status]` is undefined), and the GERENTE menu has no "Contratos e avisos".

## 3. Green

- [x] 3.1 Move the client portfolio and the client search to `src/shared/lib`, keeping the client list tests green.
- [x] 3.2 Add the contract chips to `StatusChip`.
- [x] 3.3 Add the `contracts` feature: types, API, queries, `lib/notice-deadline-preview.ts`, the list, and `ContractReviewForm`.
- [x] 3.4 Add `contracts-page.tsx`, the `/contratos` route, the GERENTE menu entry, and the MSW `POST /contratos` handler.
- [x] 3.5 Run the narrow tests until they pass, then typecheck and lint. Result: the contracts, auth, and customers tests pass; typecheck and lint are clean; the full suite passes 922 of 924, and the 2 failures are the timing tests of `customer-pages.test.tsx` that also fail on a clean develop and pass alone (46 of 46).

## 4. Refactor

- [x] 4.1 Improve names and structure without changing behavior; keep the tests green. Done: the notice and lead limits are shared by the form and the preview, the status filter is one function used by the list and the page, and the review form test lost an unused import. 474 narrow tests pass; typecheck and lint are clean.

## 5. Consolidation

- [x] 5.1 Add `e2e/contracts.spec.ts` with axe at desktop and 390 px, in both themes. 9 passed; `sign-in.spec.ts` also gets the new manager menu.
- [x] 5.2 Update the status chip table of `DESIGN.md`.
- [x] 5.3 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`, skills), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`, one at a time, and record the results. Results in `docs/changes/add-contracts-screen.md`; the only failures are the known timing tests of `customer-pages.test.tsx` and `order-editor.test.tsx`.
- [x] 5.4 Write `docs/changes/add-contracts-screen.md` from the template and evaluate the ADR. ADR-003 records the API data moved to `src/shared/lib`.
- [x] 5.5 Review the local changes with `/citi-code-review` and `/code-review` and fix the findings with tests. Fixed: the client search states and the focus were untested; a notice deadline before the year 1 and a 400 on `avisoPrevioDias`; the date keyboard; a non-ISO initial date; a client not found; a blank excerpt. Kept: `avisoTratadoEm` stays `null` until E03 changes the contract.

## 6. PM review (09/12)

- [x] 6.1 Specs: the manager menu order, one shared read of `GET /contratos`, `avisoTratadoEm` as a time, the client search after a failed reload and with a portfolio too large, the portfolio read again after `CLIENTE_NAO_ENCONTRADO`.
- [x] 6.2 Red: the menu tests, `src/shared/lib/contract-list.test.ts`, the dashboard notices key, and the three client search tests of `contract-review-form.test.tsx`.
- [x] 6.3 Green: `src/shared/lib/contract-list.ts` used by the page, the form and the dashboard; `StatusChip` takes `ContractNoticeStatus` from it; `ContractClientField` checks the data before the error; the form invalidates the portfolio.
- [x] 6.4 Run the gates and the e2e suite.
