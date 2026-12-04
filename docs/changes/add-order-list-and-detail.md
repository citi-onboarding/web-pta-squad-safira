---
change_id: add-order-list-and-detail
date: 2026-12-04
status: in-progress
owners: [Beatriz R. de Holanda Cavalcanti]
tags: [front-end, orders, customers, front-06]
related_adrs: []
openspec_change: openspec/changes/add-order-list-and-detail/
---

# Order list, order page, and the client's orders (FRONT-06)

## Objective

Let the salesperson answer "where is my order?" without asking anyone: find any order of her portfolio by client or status, see its ERP number, its items, and every change of status, and see a client's latest orders in the profile (US-009; RN-08, RN-12).

## Change made

Part 1 (PR #22, `feat/orderList`):

- `api/get-orders.ts` calls `GET /pedidos` (BACK-10, backend PR #41, commit `f3a0bcd`) with only the filters in use (`cliente`, cut to 100 characters, `status`, `pagina`). `orderListItemSchema` and `orderListPageSchema` are copied from the contract.
- `/pedidos` (`my-orders-page.tsx`) keeps the filters and the page in the address (`busca`, `status`, `pagina`), reads the list again whenever it is shown (`staleTime: 0`), and keeps the previous page while the next loads.
- `order-list.tsx` (with `showSeller` for FRONT-17) and `order-filters.tsx`; the order number's link covers the row. The chip texts moved to `shared/lib/status-labels.ts`; `DataTable` gained `rowClassName`; `format-date-time.ts` gained `formatDay`.

Part 2 (`feat/orderDetail`):

- `order-detail.tsx` completes FRONT-05's page: "← Voltar" to the list the person came from (`backTo`), or else to the order's client profile (`/clientes` when the order is not found), "Nº no ERP: <numero>", the line "<cliente> · <vendedor> · Montado no portal", and the banners of `RASCUNHO` and `BLOQUEADO_POR_CREDITO` with "Continuar montando". The send error and the sending state stay in FRONT-05's submission panel.
- `order-lines-summary.tsx` shows the read-only "Itens" table and the total; `status-history.tsx` shows "Histórico de status", sorted by date in the portal. `apiTimestamp` in `shared/lib/datetime.ts` reads the API dates with `parseAbsolute` after cutting the fraction to milliseconds, for the list, the history and the client profile.
- `order-page.tsx` reads `from` from the navigation state (only an address of the order list) and keeps it when it drops the send notice.
- `features/customers`: `get-customer-orders.ts` calls `GET /pedidos?clienteId=<id>` with its own schema (`customerOrderSchema`), `customerOrdersQueryOptions` (`staleTime: 0`), and `customer-orders.tsx`, which the profile page passes to `CustomerDetail` as `orders`, with links to the orders only for the salesperson and the sales manager (`linkOrders`).

## Resulting behavior

- `/pedidos`: "Meus pedidos", the orders of the portfolio newest first with Pedido, Cliente, Data, Status, Nº ERP ("—" when empty), and Total; filters by client and status; pages of 25; cards at 390 px; loading, empty, and error states.
- A row opens `/pedidos/<id>`. "← Voltar" returns to the list with its filters and page, also after a reload or a send notice; without the list (from a profile, after a send, or opened directly) it goes to the order's client profile, a page the sales manager may also open.
- The order page shows the number, the status chip, "Nº no ERP: <numero>" when there is one, the client (a link to the profile) and the salesperson (the code when the name is missing), and "Montado no portal". A draft says "Rascunho salvo." and an order barred by credit "Pedido barrado: crédito insuficiente.", both with "Continuar montando"; other statuses show no banner.
- "Itens": Código, Produto, Qtd ("<quantidade> <unidade>"), Preço, Subtotal, and the "Total" line.
- "Histórico de status": each change newest first, "<novo> de <anterior>" as chips (no "de" on the first change), "dd/mm/aaaa hh:mm · <usuário>" in Recife time, and the reason when there is one.
- The client profile shows "Pedidos deste cliente no portal" with the five most recent orders ("#<numero>" linking to the order, date, status chip, total), "Mostrando os 5 mais recentes de <total>." when there are more, "Nenhum pedido no portal ainda." when there are none (also the API's answer for a client outside the portfolio), and "Última compra em dd/mm/aaaa" read in UTC (the latest billed purchase from any origin, RN-17). Finance sees the order numbers as plain text, since it cannot open the order page yet (FRONT-16). A load failure shows "Não foi possível carregar os pedidos. Tente de novo." without hiding the rest of the profile.

| "Pronto quando" of the card                             | Test                                                                                                                                                                                                       |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Patrícia filters by status.                             | `my-orders-page.test.tsx` (filters); `e2e/orders.spec.ts` › "filters by status and opens an order from its row"                                                                                            |
| She opens a sent order with its ERP number and history. | `order-detail.test.tsx` › "order page header", "order items", "order status history"; `e2e/orders.spec.ts` › "shows the order with its ERP number, items, and history, and goes back to the filtered list" |
| The profile of C9001 shows its orders.                  | `customer-orders.test.tsx`; `customer-pages.test.tsx` › "client orders in the profile page"; `e2e/orders.spec.ts` › "shows the client's orders and the day of the last one in the profile"                 |

## Impact

- Consumes `GET /pedidos` and `GET /pedidos?clienteId=` of BACK-10 (contract #41, route #42 in `feat/myOrdersImpl`) and `GET /pedidos/{id}` of BACK-06. No API change requested.
- `CustomerDetail` takes the `orders` block; the profile page builds it. `OrderDetail` takes `backTo`.
- The ERP number on the order page reads "Nº no ERP: <numero>" (FRONT-05 showed a label and a value); `e2e/order-submission.spec.ts` follows it.
- `/pedidos` stays VENDEDOR-only; `/pedidos/:id` VENDEDOR and GERENTE (FRONT-17 opens the list to the others).

## Validations executed

2026-12-04, Node 22.23, part 2 (`feat/orderDetail`, after the refactor `c94de1a`):

- `pnpm format:check`: passed.
- `pnpm verify`: passed; 72 test files and 704 tests, typecheck, lint, `openspec validate --all --strict` 9/9, and the skills check.
- `pnpm test:coverage`: 704 tests passed; 98.48% statements, 94.49% branches, 98.15% functions, 98.45% lines.
- `pnpm test:e2e`: 91 passed, including the 8 of `e2e/orders.spec.ts` (axe with no violations and no horizontal scroll, desktop and 390 px).
- `pnpm build`: passed (Vite's chunk-size warning, not an error).

Part 1 is recorded in `tasks.md` (tasks 2 and 3).

## Related artifacts

- Proposal: `openspec/changes/add-order-list-and-detail/proposal.md`
- Specifications: `openspec/changes/add-order-list-and-detail/specs/orders/spec.md`, `openspec/changes/add-order-list-and-detail/specs/customers/spec.md`
- Design: `openspec/changes/add-order-list-and-detail/design.md`
- Tasks: `openspec/changes/add-order-list-and-detail/tasks.md`
- ADR: Not applicable. The decisions are local to the `orders` and `customers` features and reversible.

## Usage

A salesperson opens "Meus pedidos" in the menu, filters, and clicks an order; or opens a client's profile and clicks one of its orders.

## Implementation notes

- Merge order: FRONT-05 (#21), then BACK-10 (#41 and #42) in `develop`, then the list (#22), then this part. Until BACK-10 is merged, `GET /pedidos` answers 404 and the list and the profile block show their load errors.
- `ultimoPedidoEm` is a day sent at midnight UTC (the latest issue date of the client's titles, RN-17); reading it in Recife time would show the day before.
- The check of "Pronto quando" against the local back end (task 6.3) and the row click on Safari (iPhone) are recorded in `tasks.md`.
- Archive order: `add-new-order-screen` and `add-order-submission-states` before this change, because the `orders` delta modifies requirements they add.
