---
change_id: add-new-order-screen
date: 2026-12-02
status: in-progress
owners: [Gabriel Freitas de Albuquerque]
tags: [front-end, orders, front-04]
related_adrs: []
openspec_change: openspec/changes/add-new-order-screen/
---

# New order screen (FRONT-04)

## Objective

Let a salesperson or the sales manager build an order for a client in the portal, with the table price, the order total, and the client's available credit as the server computes them, before the order goes to the ERP (US-005, US-006, RN-01, RN-06, RN-13). It replaces the `/pedidos/novo` placeholder and opens the way for FRONT-05 (submission), FRONT-06 (order list), and FRONT-16 (blocked orders).

## Change made

- `orders` feature (`src/features/orders/`, generated with `pnpm gen:feature orders`):
  - Zod schemas copied from the BACK-06 `openapi.json` (`develop` commit `3970e60`), with the source in a comment at the top of `types/orders.ts`.
  - `searchProducts`, `openOrderDraft`, `getOrder` (404 and 400 become `null`), and `saveOrderItems`, each receiving the `ApiClient`; `orderQueryOptions` and `productSearchQueryOptions`. `api/get-orders.ts` stays as generated for FRONT-06.
  - `OrderDraftOpener` (opens the draft once and hands its id over) and `OrderEditor` (the screen), built from `ProductSearch`, `OrderItemsTable`, `OrderSummary`, and `OrderPhoneBar`, with only the shared components.
  - `types/order-lines.ts`: the rules of the lines being edited (whole quantity greater than zero, summing a repeated product, at most 50 lines) and the save-error texts by problem code. `types/order-messages.ts`: the screen texts.
- Routes: `/pedidos/novo?cliente=<id>` (`new-order-page.tsx`) opens the draft and replaces the address with `/pedidos/<id>/editar` (`edit-order-page.tsx`). The routes read the client and the session and pass them as props.
- `role-access.ts`: `/pedidos/:id/editar` for VENDEDOR and GERENTE; GERENTE still has no `/pedidos` (FRONT-17).
- Shared: `formatTime` ("HH:MM" in Recife) and `UsageBar` (the bar of the credit box), with tests; MSW defaults for `/produtos` and `/pedidos`.
- Saving: 500 ms after each change, with every quantity valid, the whole list goes to `PUT /pedidos/<id>/itens`, one request at a time, and only the latest change waits in the queue. The status, the prices, the subtotals, the total, the credit, and the save time come from that answer.
- Sprint 1 leftovers: the open tasks of the three earlier changes closed (1.2 of `add-sign-in-and-role-menu` stays open, waiting for the squad manager), the three changes archived, and the change index filled.

## Resulting behavior

- "+ Novo pedido" on the client profile opens the user's draft for that client (a new one, or the open draft or order blocked by credit the API reuses) and shows "Novo pedido · <client>". Going back or reloading reads the same order.
- The person searches active products, adds them with a quantity, edits quantities, and removes lines; each change is saved without a button. The box shows the server's limit, total, and available after the order, red and bold when negative, with "Acima do limite disponível: o envio será barrado." while "Enviar ao ERP" stays enabled.
- An order blocked by credit opens for editing and shows "Rascunho" after the first save, as the server answers.
- "Enviar ao ERP" is disabled with its reason without items, with an invalid quantity, after a failed save, or while a change waits to be saved, and hands the saved order over to FRONT-05. "Salvar rascunho e sair" saves what is pending, waits for the answer, and goes to `/pedidos` for the salesperson and to the client's profile for the sales manager; with an invalid quantity it stays, says "Corrija as quantidades marcadas antes de sair.", and focuses the marked quantity.
- The product search names each row's quantity field and button by the product, and says "Mostrando <n> de <total> produtos. Refine a busca para ver mais." when the API finds more than it shows (the search is an autocomplete and does not page).
- An order that no longer accepts changes shows "Este pedido não pode mais ser alterado." At 390 px, a bottom bar shows the total, the available limit, and "Enviar".

### Checklist and the test of each item

Unit tests with MSW (`src/features/orders/__tests__/order-editor.test.tsx` unless noted):

| Item                                                                           | Test                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/pedidos/novo` opens the draft and replaces the address                       | `order-pages.test.tsx` "opens the draft for %s and replaces the address with the order screen"                                                                                                                                    |
| Reload does not open another draft                                             | `order-pages.test.tsx` "reads the order on reload without opening another draft"; `order-draft-opener.test.tsx` "opens the draft once and hands over its id"                                                                      |
| Refused, missing, or failed client                                             | `order-draft-opener.test.tsx` "explains a client refused with %s", "says the client was not found on 404", "… without a client in the address", "offers to try again after a failure"                                             |
| Header: back link, title, status, "Rascunho #n salvo automaticamente às HH:MM" | "shows the back link, the title, the status, and the save time"                                                                                                                                                                   |
| Loading, not found, load failure                                               | "shows a loading state while the order loads", "says the order was not found", "offers to try again when the order fails to load"                                                                                                 |
| Order that no longer accepts changes                                           | "shows only the message and the back link"                                                                                                                                                                                        |
| Search with debounce, at most 8 results, columns, quantity field               | "searches after the pause and lists at most 8 products"                                                                                                                                                                           |
| Refine the search when the API finds more                                      | "asks to refine the search when the API finds more than the page", "does not ask to refine when every product found is shown"                                                                                                     |
| No product found                                                               | "says when no active product is found"                                                                                                                                                                                            |
| Add a product                                                                  | "adds the product with its quantity and clears the search"                                                                                                                                                                        |
| Invalid quantity in the search                                                 | "refuses the quantity %j typed in the search"                                                                                                                                                                                     |
| Repeated product with the resulting quantity                                   | "sums a repeated product and says the resulting quantity"                                                                                                                                                                         |
| 51st line refused; summing still works at 50                                   | "refuses a 51st line but still sums into an existing one"                                                                                                                                                                         |
| Item table, columns, empty state                                               | "lists the items with the server's prices and subtotals", "says there are no items yet"                                                                                                                                           |
| Invalid quantity in the table and "—"                                          | "marks an invalid quantity, shows no subtotal, and does not save"                                                                                                                                                                 |
| Quantity above 9999                                                            | "marks a quantity above 9999, disables sending, and does not save", "accepts 9999 as a line quantity"                                                                                                                             |
| Remove a line                                                                  | "removes a line"                                                                                                                                                                                                                  |
| Automatic saving with the server's numbers                                     | "saves the whole list once and shows the server's total"                                                                                                                                                                          |
| One PUT per change, none while idle                                            | "sends one PUT per change and none after the answer while the person does nothing"                                                                                                                                                |
| One save at a time, only the latest queued                                     | "sends one save at a time and then only the latest change"                                                                                                                                                                        |
| `BLOQUEADO_POR_CREDITO` becomes `RASCUNHO` after a change                      | "shows the status the server returns for an order blocked by credit"                                                                                                                                                              |
| Save errors by code and retry                                                  | "explains %s", "explains an order that no longer accepts changes", "offers to try again after a network failure"                                                                                                                  |
| Credit box and negative available in red and bold                              | "shows the client and the server's values", "warns above the limit and keeps the send button enabled"                                                                                                                             |
| "Enviar ao ERP" disabled with its reason                                       | "disables sending without items and says why", "disables sending with an invalid quantity and says why", "disables sending while a change waits to be saved", "disables sending after a failed save until it is saved"            |
| "Enviar ao ERP" hands over to FRONT-05                                         | "hands the order over when sending"                                                                                                                                                                                               |
| "Salvar rascunho e sair" by role                                               | "saves pending changes and goes to the salesperson's orders", "takes the sales manager back to the client's profile"; `order-pages.test.tsx` "leaving the order screen"                                                           |
| "Salvar rascunho e sair" saves first, stays on failure or invalid quantity     | "saves a pending change before leaving and leaves only after the answer", "stays and shows the error when the save before leaving fails", "does not leave with an invalid quantity: says why and focuses the line"                |
| Phone bar                                                                      | "shows the total, the available limit, and the send button"                                                                                                                                                                       |
| Access by role                                                                 | `role-access.test.ts` (VENDEDOR, GERENTE, FINANCEIRO, ADMINISTRADOR on `/pedidos/<id>/editar`; GERENTE on `/pedidos`); `order-pages.test.tsx` "denies the order screen to %s", "keeps the order list closed to the sales manager" |
| API functions and query options                                                | `orders-api.test.ts`                                                                                                                                                                                                              |
| Shared pieces                                                                  | `src/shared/lib/format-time.test.ts`, `src/shared/components/ui/__tests__/usage-bar.test.tsx`                                                                                                                                     |
| Client profile leads to the order screen                                       | `src/app/routes/customer-pages.test.tsx` "opens the client's draft and lands on its order screen"                                                                                                                                 |

Playwright + axe (`e2e/new-order.spec.ts`): an empty draft, a draft above the limit, and the search results, at desktop and 390 px in both themes, with no axe violations and no horizontal scroll; the flow of adding a product; the phone bar; and the task's "Pronto quando" path: from the client profile through "+ Novo pedido", an order of 10 items at 390 px without horizontal scroll, then a reload that finds the same draft (same address, "Rascunho #12", 10 items, same total) without opening another one.

**Not measured:** the non-functional requirement of building an order of up to 10 items in less than 3 minutes (PRD section 8, cited in the task's details). What was verified is accessibility (axe) and the 390 px layout; the time to build an order was not timed with a person.

## Impact

- **API:** consumes `GET /produtos`, `POST /pedidos`, `GET /pedidos/{id}`, and `PUT /pedidos/{id}/itens` of BACK-06; no API change. Every answer is validated with Zod.
- **Routing:** new `/pedidos/:id/editar`; `/pedidos/novo` opens the draft instead of a placeholder.
- **Security:** the server decides the portfolio, the prices, the totals, and the credit; the route access only hides pages.
- **Downstream:** FRONT-05 implements the submission behind `onSend`; FRONT-06 completes `api/get-orders.ts`; FRONT-17 gives the sales manager `/pedidos`.
- **OpenSpec:** new capability `orders`; the three Sprint 1 changes are archived and their specs now live in `openspec/specs/`.

## Validations executed

All on 2026-12-02, on branch `feat/newOrderScreen`, after merging `origin/develop` (PR #18) the source review, and the save-loop fix:

- `pnpm format:check`: passed.
- `pnpm verify`: passed; 61 test files and 429 tests, typecheck, lint (architecture included), `openspec validate --all --strict` 6/6, and the skills check.
- `pnpm test:coverage`: 429 tests passed; 97.42% statements, 93.41% branches, 96.49% functions, 97.38% lines.
- `pnpm test:e2e`: 63 passed, including the 15 of `e2e/new-order.spec.ts` (axe with no violations and no horizontal scroll at 390 px, both themes, and the 10-item order found again after a reload).
- `pnpm build`: passed (Vite's chunk-size warning, not an error).
- `openspec validate add-new-order-screen --strict`: valid (part of `pnpm verify`).
- Red, Green, and Refactor evidence is in `openspec/changes/add-new-order-screen/tasks.md`.
- After the review of PR #20, on 2026-12-03 with Node 22.22.3: `pnpm format:check` passed; `pnpm verify` passed with 61 files and 437 tests; `pnpm test:coverage` 97.86% statements, 94.24% branches; `pnpm test:e2e` 63 passed; `pnpm build` passed. Red and Green in `tasks.md`, section 8.

The gates ran on this machine with `NODE_OPTIONS=--no-experimental-webstorage` (on `pnpm verify` and `pnpm test:coverage`): it has Node 26.13.1, whose experimental `localStorage` hides the jsdom one and breaks 13 theme tests that existed before this task (`src/shared/lib/theme.test.ts` and `src/shared/components/ui/__tests__/theme-switch.test.tsx`). `package.json` asks for Node >=22.12 and the CI runs Node 22, where the flag is not needed; the CI run is the clean evidence.

## Related artifacts

- Proposal: `openspec/changes/add-new-order-screen/proposal.md`
- Specification: `openspec/changes/add-new-order-screen/specs/orders/spec.md`
- Design: `openspec/changes/add-new-order-screen/design.md`
- Tasks: `openspec/changes/add-new-order-screen/tasks.md`
- ADR: Not applicable (see Implementation notes).
- Contract: `openapi.json` of `backend-pta-squad-safira`, `develop` commit `3970e60`.

## Usage

- From a client profile, "+ Novo pedido"; or open `/pedidos/novo?cliente=<client id>` signed in as a salesperson or the sales manager.
- Run the screen against the simulated API: `pnpm test:e2e -- e2e/new-order.spec.ts`.

## Implementation notes

- **ADR evaluation:** none needed. The screen follows the existing feature pattern; the shared `formatTime` and `UsageBar` are local and reversible.
- **Difference from the prototype:** "Enviar ao ERP" stays enabled above the available limit, with the warning, because the server records the block (US-006, RN-03); the prototype marks that part as pending design. The prototype's toasts appear as banners, and a status chip shows the server's status next to the title.
- **Node version:** this machine runs Node 26.13.1, whose experimental `localStorage` hides the jsdom one and breaks the existing theme tests. The project requires Node 22; the unit tests and coverage ran with `NODE_OPTIONS=--no-experimental-webstorage`, which behaves like Node 22 there.
- **Test text:** `formatMoney` writes a non-breaking space; Testing Library normalizes the page text but not the expected string, so the tests compare with plain spaces.
- **Save loop fixed (2026-12-02):** the manual test against the real API found the automatic save in a loop: `orderQueryOptions(...).queryKey` built a new array on each render, so the memoized save and the saving effect changed on every render, and each answer scheduled another `PUT` until the API answered 429 (total R$ 0,00 and "Não foi possível salvar o rascunho."). The key is now memoized by client and order id. The test that proves it counts the `PUT` calls with MSW: one change gives exactly one, and none follow the answer; before the fix it saw 5 in 200 ms.
- **Quantity above 9999:** the BACK-06 contract limits each item to 9999. The screen marks such a line with "A quantidade máxima por item é 9999." (not a prototype text), shows "—" as its subtotal, disables "Enviar ao ERP", and does not save, so the server's `QUANTIDADE_INVALIDA` never reaches the generic save error.
- **Review of PR #20 (2026-12-03):** "Salvar rascunho e sair" left without saving when a quantity was invalid (a product added just before emptying another line was lost); it now stays, says why, and focuses the marked quantity. Sending waits for the save, saves go one at a time, the search rows name their product, and the search asks to refine when the API finds more than 8 (PM decision: an autocomplete does not page). Evidence in `tasks.md`, "Review before merge (PR #20)".
- **Visual proposal:** `DESIGN.md` asks each screen task to check the prototype checklist, the original prototype, and the visual proposal. The proposal was consulted and does not cover "Novo pedido" (it covers the sign-in, the Painel do comercial, and the manager app); see `design.md`.
