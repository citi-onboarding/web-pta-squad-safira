# Design: Customer list and profile

See `proposal.md` for the motivation and the scope, and `specs/customers/spec.md` and `specs/erp-sync/spec.md` for the behavior. Sources: task FRONT-03, PRD 4.2, 10.1, US-002, US-004, RN-01, RN-02, RN-08, RN-13, the prototype screens "Busca e ficha do cliente" (3.2 and 3.3), and `DESIGN.md`.

## Context

- FRONT-01 (pull request #10) provides the session (`useSessao`), the role menu (`menuByRole`, `canOpen`), the protected routes, and one credentialed API client created by `AuthRoot` and read with `useAuthApiClient`. `/clientes` exists as a title-only placeholder. `canOpen` compares the address with the menu entries exactly, so `/clientes/:id` would be denied.
- FRONT-02 (pull request #11) provides `DataTable` (a table on larger screens, stacked cards on the phone), `StatusChip` (with the client statuses), `LoadingState`, `EmptyState`, `ErrorState`, `Banner`, `Card`, `Button`, `TextField`, `BackLink`, `SyncIndicator`, `formatMoney`, and `formatDateTime` (Recife time). The header of `AppShell` keeps a place for the sync indicator.
- BACK-05 (branch `feat/customersApi`, commit `b4c889c`) publishes `GET /clientes?busca=&pagina=` (`{ itens, total, pagina, tamanhoPagina: 60 }`) and `GET /clientes/{id}` (profile with `credito`, `titulosVencidos`, `ultimoPedidoEm`, `ultimaSincronizacao`); a client outside the portfolio answers 404. BACK-03 (pull request #16, commit `f2df903`) publishes `GET /sync/status` (`{ ultimaSincronizacaoOk, ultimoResultado }`). Neither is merged; the web client follows their `openapi.json`.
- The repository has no generator of types from OpenAPI; FRONT-01 copied its Zod schemas from the BACK-01 `openapi.json`.

## Goals / Non-Goals

**Goals:**

- The screens follow the API exactly: amounts, statuses, and the portfolio come from the server; the web client never recalculates credit or filters clients.
- Every call is validated with Zod at the feature boundary, so a contract change fails loudly instead of showing wrong numbers.
- Only components of the design system, with the states it defines.

**Non-Goals:**

- Client-side pagination, sorting, or filtering.
- Caching beyond the TanStack Query defaults of the project.

## Decisions

### Feature layout

- `src/features/customers` (generated with `pnpm gen:feature customers`, then shaped to the task tree):
  - `types/customer.ts`: Zod schemas for the list page, list item, profile, credit position, and overdue receivable, copied from the BACK-05 `openapi.json`.
  - `api/get-customers.ts`, `api/get-customer.ts`: call the injected `ApiClient`; `getCustomer` returns `null` on 404, like `getSession` returns `null` on 401, because "not found" is a normal answer here.
  - `queries/customers-query.ts`: `customersQueryOptions(client, { busca })` and `customerQueryOptions(client, id)`.
  - `components/customer-search.tsx`, `customer-list.tsx`, `customer-detail.tsx`, `credit-summary.tsx`: render only; they receive data and callbacks.
- `src/features/erp-sync`: `types/sync-status.ts`, `api/get-sync-status.ts`, `queries/sync-status-query.ts`, and `components/erp-sync-indicator.tsx`, which maps the status to the shared `SyncIndicator`. A separate feature because the indicator belongs to every page, not to the client area (`erp-sync` capability).
- `src/app/routes/customers-page.tsx` and `customer-page.tsx` (task tree) replace `clients-page.tsx`; `new-order-page.tsx` and `triage-page.tsx` are title-only placeholders for FRONT-04 and FRONT-08.

### API client

- The pages in `src/app` read the credentialed client created by `AuthRoot` (`useAuthApiClient`) and pass it to the query options of `customers` and `erp-sync`. The app layer may import features; features never import each other.
- Rejected: a second credentialed client inside each feature (FRONT-01 open question 5 allows it). Two clients would duplicate configuration and the `onUnauthorized` hook a later task adds; one client created once is simpler.

### Contract types

- Zod schemas copied by hand from the BACK-05 and BACK-03 `openapi.json`, with the source commit in a comment, like FRONT-01. Objects are strict only where the contract is strict, so an extra field added later by the API does not break the screen.
- Rejected: adding `openapi-typescript` to generate types from the back-end file. It is a new dependency reading a file from another repository; types alone would not validate responses at runtime, which `AGENTS.md` requires.

### Search

- The term lives in the address (`/clientes?busca=…`) through `useSearchParams`, updated with `replace` so typing does not fill the browser history. Going back from a profile keeps the search (spec).
- `CustomerSearch` keeps what is being typed and reports it after 300 ms without typing. The term is sent to the API as typed; the API trims it and decides how it matches (BACK-05).
- Query key `["customers", "list", { busca }]`; `placeholderData: keepPreviousData` keeps the previous results on screen while the next search loads, so the list does not jump.
- Only the first page is requested (`pagina=1`); when `total` is larger than the items, the list shows "Mostrando N de T. Refine a busca." (prototype 3.2).

### Presentation

- CNPJ shown as 00.000.000/0000-00 by `formatCnpj` in `src/shared/lib` (orders and the triage will show CNPJs too); money by `formatMoney`; dates without time (`vencimento`, `YYYY-MM-DD`) as dd/mm/aaaa by a shared `formatDate`; moments (`clientesEm`, `ultimaSincronizacaoOk`) through `parseAbsolute` and `formatDateTime`.
- The salesperson column, the "sua carteira" text, and the "+ Novo pedido" action depend on the role of the session; which clients appear depends only on the API.
- Credit summary: the available amount as the main number; the sum in the order of the prototype; a usage bar of (open + overdue) / limit, capped at 100 %, drawn with tokens and announced as text ("Usado: 40 % do limite"); a negative available amount adds the text "Acima do limite" and an icon (DESIGN.md, "Money").
- The bar is the only drawing not taken from a shared component; it is local to `credit-summary.tsx` and uses only tokens.

### Access and navigation

- `menuByRole` gains "Clientes" for GERENTE and FINANCEIRO after their initial page (prototype menus, PRD 4.2).
- `canOpen` accepts the menu address and the addresses below it (`/clientes/…`), plus `/pedidos/novo` and `/triagem` for VENDEDOR and GERENTE (the roles that create orders and use the triage, PRD 4.2 and the prototype menus). The menu highlight in `AppShell` follows the same rule, so "Clientes" stays highlighted on a profile.
- "+ Novo pedido" leads to `/pedidos/novo?cliente=<id>` and "Subir documento na triagem" to `/triagem?cliente=<id>`; FRONT-04 and FRONT-08 replace the placeholders and read the client from the address.

### Sync indicator

- `AppShell` renders `ErpSyncIndicator` in its reserved header place and, when the ERP is down, the shared error `Banner` at the top of the content. `ultimoResultado === "FALHA"` means "ERP fora do ar"; without `ultimaSincronizacaoOk`, or when the request fails, nothing is shown (spec). The query does not retry on error and does not block the page.

### Prototype checklist

- Every item of "Clientes – busca" and "Ficha do cliente" in the prototype checklist is covered by the specs, except: the "↻ Atualizar do ERP" button (the route is administrator-only, BACK-03 decision 4), the high-risk alert of the list (US-028, Should), and the next-attempt sentence of the ERP down banner (not returned by the API). The risk block and the client orders block are reserved places until FRONT-10 and FRONT-06.

### Tests

- Unit and component tests with Vitest, Testing Library, and MSW (HTTP only), one file per spec requirement group; the pages are tested with the real router (`createMemoryRouter`) and the auth client, as in FRONT-01.
- Playwright + axe with the API simulated by `page.route`, like FRONT-01: list, search, profile, blocked client, 404, and the 390 px width.

## Risks / Trade-offs

- [BACK-05 or BACK-03 contract changes before merge] → Zod fails at the boundary and the error state shows; the schemas cite the source commit to compare.
- [`/pedidos/novo` and `/triagem` are placeholders] → the addresses are the contract with FRONT-04 and FRONT-08; recorded in the change summary.
- [Hand-copied schemas drift from the API] → the final check with real data (BACK-03, BACK-04, and BACK-05 running locally) exercises every schema before the pull request.
- [Debounce makes tests slower] → component tests use fake timers for the pause.

## Migration Plan

No migration. The placeholder `clients-page.tsx` is replaced; rollback is reverting the change.
