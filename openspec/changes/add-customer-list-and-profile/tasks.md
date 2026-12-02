# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `customers` and `erp-sync` specs, and the design.
- [x] 1.2 Run `openspec validate add-customer-list-and-profile --strict`.

## 2. Red

- [x] 2.1 Generate the feature with `pnpm gen:feature customers` and remove the generated example files that the task tree does not use.
- [x] 2.2 Developer writes tests for the shared `formatCnpj` and `formatDate`.
- [x] 2.3 Developer writes tests for `getCustomers`, `getCustomer` (including `null` on 404), and their query options, with MSW.
- [x] 2.4 Developer writes component tests for the search (pause before searching, only the last term sent), the list (columns, values, salesperson column by role, negative credit, opening a profile), and the list states (loading, empty, refine, error with retry).
- [x] 2.5 Developer writes component tests for the profile (data, data freshness, credit summary, usage bar text, above the limit, overdue receivables or none, "+ Novo pedido" by status and role, "Subir documento na triagem" by role, orders block, churn risk placeholder) and its states (loading, not found, error with retry).
- [x] 2.6 Developer writes tests for `getSyncStatus` and the header indicator (synchronized, ERP down with banner, nothing yet, request failed).
- [x] 2.7 Developer writes tests for the role access (menu entries of GERENTE and FINANCEIRO, client profile address allowed, administrator denied, `/pedidos/novo` and `/triagem` for VENDEDOR and GERENTE) and for the pages with the router (search kept in the address and after coming back from a profile).
- [x] 2.8 Run the tests and confirm that they fail for the expected reason.

## 3. Green

- [x] 3.1 Implement `formatCnpj` and `formatDate` in `src/shared/lib`.
- [x] 3.2 Implement the `customers` types, API functions, and query options.
- [x] 3.3 Implement `CustomerSearch`, `CustomerList`, `CreditSummary`, and `CustomerDetail` with the design system components.
- [x] 3.4 Implement the `erp-sync` feature and render the indicator and the ERP down banner in `AppShell`.
- [x] 3.5 Update `menuByRole`, `canOpen`, and the menu highlight in `AppShell`.
- [x] 3.6 Add `customers-page.tsx`, `customer-page.tsx`, `new-order-page.tsx`, and `triage-page.tsx`, update `router.tsx`, and remove `clients-page.tsx`.
- [x] 3.7 Run the tests until they pass.

## 4. Refactor

- [x] 4.1 Polish the screens following `DESIGN.md` and the `distrilux-ui` skill (with the Impeccable skill in Claude Code), keeping only design system components and tokens.
- [x] 4.2 Run the tests again after refactoring.

## 5. Consolidation

- [x] 5.0 Give the "Cliente não encontrado." and failure screens a level 1 heading read only by screen readers (found by the `distrilux-ui` review), test first.
- [x] 5.1 Developer writes Playwright + axe tests: list, search, profile, blocked client, client not found, and the 390 px width.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`.
- [x] 5.3 Write `docs/changes/add-customer-list-and-profile.md` using `docs/templates/change.md`, and evaluate whether an ADR is needed.
- [x] 5.4 Run `openspec validate add-customer-list-and-profile --strict`.
- [x] 5.4.1 Fix the review findings of `citi-review-change`, test first: loading on every search, the field following the address, the empty portfolio messages, an invalid client id, and the missing scenario tests.
- [x] 5.5 After BACK-03, BACK-04, and BACK-05 run together locally, sign in as Patrícia and check the task checklist with real data.
- [x] 5.5.1 Write "1 cliente" in the singular when the portfolio total is 1 (found in the check with real data), test first.
- [x] 5.6 Open the pull request to `feat/FRONT-02-design-system`. Done: pull request #13, merged into `develop` with #16 (closed on 2026-12-02, FRONT-04).
