---
change_id: add-customer-list-and-profile
date: 2026-11-28
status: shipped
owners: [Beatriz]
tags: [front-end, customers, erp-sync]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-02-add-customer-list-and-profile/
---

# Client list and client profile (FRONT-03)

> **Updated by `update-navigation-and-client-search` (02/12/2026):** the list now loads the whole portfolio once, searches it in the browser with typing mistakes tolerated and shows pages of 25. `getCustomers` and the "Mostrando N de T. Refine a busca." message described below no longer exist; see `docs/changes/update-navigation-and-client-search.md`.

## Objective

Let a salesperson find a client of their own portfolio and see whether and how much the client can buy, before calling the client (US-004, RN-01, RN-02, RN-08). It replaces the `/clientes` placeholder and opens the way for FRONT-04 (new order), which starts from the client profile.

## Change made

- `customers` feature (`src/features/customers/`): Zod schemas copied from the BACK-05 contract (there is no type generator), `getCustomers` and `getCustomer` (a 404 becomes `null`), the TanStack Query options, and the `CustomerSearch`, `CustomerList`, `CreditSummary` and `CustomerDetail` components, built only with the FRONT-02 design system.
- `erp-sync` feature (`src/features/erp-sync/`): `getSyncStatus` (BACK-03 `GET /sync/status`), the header indicator and the "ERP fora do ar" banner.
- Pages in `src/app/routes/`: `customers-page.tsx` (`/clientes`), `customer-page.tsx` (`/clientes/:id`), and the placeholders `new-order-page.tsx` (`/pedidos/novo`) and `triage-page.tsx` (`/triagem`), which FRONT-04 and FRONT-08 will build. `clients-page.tsx` was removed.
- `role-access.ts`: the GERENTE and FINANCEIRO menus gained "Clientes" (prototype menus and PRD 4.2); `canOpen` accepts pages below a menu entry (`/clientes/:id`) and the order and triage pages for VENDEDOR and GERENTE; `menuEntryFor` keeps the menu highlighted on inner pages.
- `AppShell`: the sync indicator in the header from 1024 px and above the content below that, the ERP down banner, and `min-w-0` on `<main>`, so a wide table scrolls inside its own box instead of pushing the page sideways (the overflow already existed between 768 and about 1000 px).
- Shared: `formatCnpj` and `formatDate` (`YYYY-MM-DD` to `DD/MM/YYYY`, for due dates, which have no time) in `src/shared/lib/`, and `ButtonLink` (a router link with the button look) in `button.tsx`, with its test.
- The search term lives in the address (`/clientes?busca=...`, replaced on each search, 300 ms after the last key). The list sends the term to the profile in the navigation state, so "← Clientes" goes back to the same search. When the address changes from outside the field (the "Clientes" menu entry), the field starts again from the new address.
- Each search shows its own loading state; the previous results are not kept on screen while the next search loads, so they are never read as the answer to the new term.
- The visual was polished with the `impeccable` skill and checked against the `distrilux-ui` skill, keeping every value from `DESIGN.md`.

## Resulting behavior

- `/clientes` shows the portfolio without typing; the search finds by part of the name, the code, or the CNPJ with or without punctuation. Columns: name, code, CNPJ, city/state, status and available credit, plus the salesperson for the manager and finance roles.
- Loading on opening and on every new search, empty ("Nenhum cliente encontrado na sua busca."; without a term, "Nenhum cliente na sua carteira." for a salesperson and "Nenhum cliente cadastrado." for the other roles), error with "Tentar de novo", and, above 60 matches, "Mostrando 60 de N. Refine a busca.".
- The profile shows the client data, the status chip, the credit summary (limit − open − overdue = available, which may be negative, with "Acima do limite", a usage bar and the sum), the overdue receivables or "Nenhum título vencido.", a reserved place for the churn risk, "Nenhum pedido no portal ainda." and when the ERP data was synchronized.
- "+ Novo pedido" and "Subir documento na triagem" for VENDEDOR and GERENTE; for a blocked or inactive client "+ Novo pedido" is disabled with the reason next to it (RN-02). FINANCEIRO sees neither action. The administrator has no client area.
- A client of another portfolio, a missing client, or an address without a valid client id (the API answers 400) shows "Cliente não encontrado." and "← Clientes", without saying which case it is (RN-08). This screen and the failure screen have a level 1 heading "Ficha do cliente" read only by screen readers.
- Every signed-in page shows "Sincronizado com o ERP em …"; when the last sync failed, "ERP fora do ar · dados de …" and the banner "O ERP está fora do ar. Você está vendo os dados sincronizados em …".
- At 390 px, 800 px and 1440 px, in both themes, nothing scrolls sideways and axe finds no violations.

## Impact

- API: consumes `GET /clientes`, `GET /clientes/{id}` (BACK-05, branch `feat/customersApi`) and `GET /sync/status` (BACK-03, pull request #16) as published in their `openapi.json`. No change to the API. The pages only show what the API returns; the portfolio is decided by the server.
- Navigation: new routes `/clientes/:id`, `/pedidos/novo` and `/triagem`; "Clientes" added to the manager and finance menus, after their initial page, which does not change.
- Tests updated on purpose: the menu expectations of the manager and finance roles in `src/app/auth-routes.test.tsx` and `e2e/sign-in.spec.ts`.
- No new dependency.

## Validations executed

- `pnpm verify` (typecheck, lint, tests, OpenSpec, skills): 51 files, 312 tests passed.
- `pnpm test:coverage`: 98.2 % of lines.
- `pnpm format:check`: all files formatted.
- `pnpm build`: succeeded.
- `pnpm test:e2e`: 47 tests passed. `e2e/customers.spec.ts` covers the list, the profile, a blocked client and a client not found at 1440, 800 and 390 px in both themes (axe and no horizontal scrolling), the search by CNPJ with punctuation, going back with the search kept, and a search without results.
- `openspec validate add-customer-list-and-profile --strict`: valid.
- With real data (task 5.5), on 29/11/2026, with the API of BACK-05 merged with BACK-03 and BACK-04 and synchronized with the ERP: signed in as Patrícia, the list showed her 28 clients; `barreiros`, `C0116`, `92.445.886/0001-03` and `92445886000103` found the same client; the profile of C0116 showed R$ 42.000,00 − R$ 1.515,78 − R$ 757,89 = R$ 39.726,33, the same value as in the list; the blocked client showed the notice and the disabled order button; and a client of another salesperson opened by its address showed "Cliente não encontrado.". Patrícia's salesperson code was changed to the ERP value in the local database only (see the BACK-05 pull request).

## Related artifacts

- Proposal: `openspec/changes/archive/2026-12-02-add-customer-list-and-profile/proposal.md`
- Specifications: `openspec/changes/archive/2026-12-02-add-customer-list-and-profile/specs/customers/spec.md` and `specs/erp-sync/spec.md`
- Design: `openspec/changes/archive/2026-12-02-add-customer-list-and-profile/design.md`
- Tasks: `openspec/changes/archive/2026-12-02-add-customer-list-and-profile/tasks.md`
- ADR: Not applicable. The decisions stay inside the existing architecture and design system.

## Usage

- Sign in as a salesperson (`patricia@distrilux.test`) and open "Clientes". The API must be running with BACK-05 for real data; the unit and browser tests simulate it.
- To link to a client: `/clientes/<id>`. To link to a search: `/clientes?busca=<term>`.
- Show a CNPJ with `formatCnpj(digits)` and a date without time with `formatDate("YYYY-MM-DD")`.

## Implementation notes

- Only the first page of the search is shown (60 clients); above that the person refines the search. Paging can come later if DistriLux needs it.
- "Atualizar do ERP" is out of scope: in BACK-03 the on-demand sync is for the administrator only. The churn risk alert waits for the risk calculation; the profile keeps its place.
- `ultimoPedidoEm` is always `null` until orders exist (FRONT-04/BACK-06), so the profile shows "Nenhum pedido no portal ainda.".
- Suggested follow-ups found by the `distrilux-ui` review, left out because they change the shared design system: a progress bar component (the credit usage bar is built in `credit-summary.tsx`) and a text link component (the client name link in `customer-list.tsx` is styled by hand so long names can wrap).
- The ERP sync indicator shows nothing while the status loads or when the request fails, as in the specification.
- Found by the review but outside this change: the sign-out failure message in `app-shell.tsx` ("Não foi possível sair. Tente novamente.") comes from FRONT-02 and shows no icon, while `DESIGN.md` asks for icon and text. It can be fixed in a FRONT-02 follow-up.
