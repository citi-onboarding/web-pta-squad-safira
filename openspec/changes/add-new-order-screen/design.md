# Design: New order screen

See `proposal.md` for the motivation and the scope, and `specs/orders/spec.md` for the behavior. Sources: task FRONT-04, US-005, US-006, RN-01, RN-03, RN-06, RN-13, the prototype screen "Novo pedido", and `DESIGN.md`.

`DESIGN.md` asks each screen task to check three references: the prototype checklist, the original DistriLux prototype, and the visual proposal. The checklist and the "Novo pedido" screen of the prototype are the sources above. The visual proposal was consulted on 2026-12-02 and does not cover the "Novo pedido" screen: it covers the sign-in, the salesperson's dashboard ("Painel do comercial"), and the sales manager's app (`DESIGN.md`, "Visual proposal", "What it decides"). This screen therefore follows the prototype and the tokens and components of `DESIGN.md`.

## Context

- FRONT-01 provides the session, `menuByRole`, `canOpen`, and one credentialed `ApiClient` read with `useAuthApiClient`. FRONT-02 provides the shared components (`DataTable`, `TextField`, `Input`, `FieldMessage`, `Button`, `Banner`, `BackLink`, `StatusChip` with the order statuses, `EmptyState`, `LoadingState`, `ErrorState`) and `formatMoney`. FRONT-03 adds the client profile with "+ Novo pedido" linking to `/pedidos/novo?cliente=<id>`, and `/pedidos/novo` is a title-only placeholder.
- BACK-06 is merged into `develop` of `backend-pta-squad-safira`. Its `openapi.json` (at `develop` commit `3970e60`; the file last changed in `caff015`) publishes `GET /produtos?busca=&pagina=` (20 per page), `POST /pedidos { clienteId }` (201 new draft, 200 reused), `GET /pedidos/{id}`, and `PUT /pedidos/{id}/itens { itens: [{ produtoId, quantidade }] }`. Errors 409 and 422 carry an `OrderProblem` with a `codigo`; the `detail` is in English and is not for the screen.
- Since commit `473fa91` of BACK-06 (PM review of PR #29, 2026-12-01), `POST /pedidos` also returns the user's order in `BLOQUEADO_POR_CREDITO` for the client with 200, and `PUT` on that order brings it back to `RASCUNHO` with a history entry.

## Goals / Non-Goals

**Goals:**

- The screen shows the server's numbers: status, prices, subtotals, total, credit, and available after the order always come from the latest API answer.
- Every answer is validated with Zod at the feature boundary.
- Only shared components, with the loading, empty, and error states of `DESIGN.md`.

**Non-Goals:**

- The submission flow, its blocks, the price modal, and its errors (FRONT-05).
- Offline editing or keeping unsaved items across a reload.

## Decisions

### Feature layout

- `src/features/orders`, generated with `pnpm gen:feature orders`:
  - `types/orders.ts`: Zod schemas copied from the BACK-06 `openapi.json` (product page, order, order problem), with the source commit in a comment at the top.
  - `api/open-order-draft.ts`, `api/get-order.ts`, `api/save-order-items.ts`, `api/search-products.ts`: one call each through the injected `ApiClient`. `getOrder` returns `null` on 404 and 400, like `getCustomer`.
  - `api/get-orders.ts` stays as generated, for FRONT-06 to complete; the generated `components/orders-card.tsx` and its test are deleted.
  - `queries/orders-query.ts`: `orderQueryOptions(client, id)` and `productSearchQueryOptions(client, busca)`.
  - `components/`: the screen parts. They receive the `ApiClient`, the role, and callbacks as props; they never call `useAuthApiClient` or `useSession`.
- `src/app/routes/new-order-page.tsx` (replaces the placeholder) and `edit-order-page.tsx`: they read the client and the session, as `customer-page.tsx` does, and pass them down.
- Products belong to the `orders` feature: the search exists only to build orders, and a feature must not import another one.

### Opening the draft

- `/pedidos/novo?cliente=<id>` calls `POST /pedidos` once and navigates to `/pedidos/<id>/editar` with `replace`. The `/novo` address leaves the history, so going back or reloading reads the order instead of opening another draft. A guard keeps the request from running twice when React mounts the page twice in development; the server would reuse the draft anyway.
- Errors map from the `codigo` of the problem: `CLIENTE_BLOQUEADO` and `CLIENTE_INATIVO` use the texts of the BACK-06 task ("Cliente bloqueado: não pode receber pedido novo." and "Cliente inativo: não pode receber pedido novo."); 404, 400, and a missing `cliente` show "Cliente não encontrado." Other failures follow the error pattern of FRONT-03 ("Não foi possível abrir o pedido. Tente de novo.").

### Status shown from the server

- The order status appears as a `StatusChip` next to the title. The prototype has no chip there; it is added because an order reopened from `BLOQUEADO_POR_CREDITO` must show its real status, and the task asks the screen to show `RASCUNHO` after the first save. The chip uses only the status of the latest answer.
- An order in `RASCUNHO` or `BLOQUEADO_POR_CREDITO` opens for editing. Any other status shows only "Este pedido não pode mais ser alterado." and the back link (developer decision, 2026-12-01). FRONT-06 builds the read-only order page.

### Automatic saving

- The screen keeps the lines being edited (product, code, description, unit, quantity as typed). 500 ms after the last change, if every quantity is a whole number from 1 to 9999, it sends the whole list with `PUT /pedidos/<id>/itens`. With an invalid quantity it waits: the server would refuse the list with `QUANTIDADE_INVALIDA`.
- One `PUT` at a time (review of PR #20, 2026-12-03): a change made while a save waits for its answer is queued, and a newer change takes the place of the queued one, so the answers arrive in the order the lists were sent and an earlier list never overwrites a newer one on the server. Each answer updates the order in the query cache (status, numbers, save time, prices, and subtotals); the quantities the person is typing stay as typed. Before the review, two `PUT`s could be in flight and the screen applied only the latest answer, which protected the screen but not the order stored on the server.
- The box values, the line subtotals, and the status come from the answer; the browser never multiplies or subtracts. Until the first answer after adding a product, its price is the one the search showed and its subtotal waits for the server.
- "Rascunho #<numero> salvo automaticamente às HH:MM" uses the order's `numero` and its `atualizadoEm`, parsed with `parseAbsolute` and shown in Recife time with the shared `formatTime`.
- One change, one save. The save depends on the order's query key, and the saving effect depends on the save; both keep their identity across renders (the key is memoized by client and order id), so an answer that re-renders the screen does not schedule another save. Found in the developer's manual test against the real API on 2026-12-02: an unstable key made each answer trigger a new `PUT` until the API answered 429.
- Rejected: a save button. The prototype saves automatically.

### Errors when saving

The texts were chosen by the developer on 2026-12-01, because the prototype shows none and the submission errors are FRONT-05's:

| Code                       | Text                                                                  |
| -------------------------- | --------------------------------------------------------------------- |
| `PRODUTO_INATIVO`          | "<code> está inativo no ERP. Remova o item para salvar."              |
| `PRODUTO_NAO_ENCONTRADO`   | "<code> não existe mais no catálogo. Remova o item para salvar."      |
| `VALOR_ACIMA_DO_PERMITIDO` | "O total passou do valor máximo de um pedido. Reduza as quantidades." |
| `STATUS_NAO_EDITAVEL`      | "Este pedido não pode mais ser alterado."                             |
| `QUANTIDADE_INVALIDA`      | Never sent: a line above 9999 is marked first (see below)             |
| Any other failure          | "Não foi possível salvar o rascunho. Tente de novo." with a retry     |

The code of the product comes from the line with the `produtoId` of the problem.

- **Quantity above 9999 (review of 2026-12-02):** the BACK-06 contract limits `OrderItem.quantidade` to 9999 and the server refuses more with `QUANTIDADE_INVALIDA`, which would show the generic error and fail again on every retry. The cap is checked where the line's quantity is validated (`lineQuantityError` in `types/order-lines.ts`): the line is marked invalid with "A quantidade máxima por item é 9999.", the subtotal shows "—", "Enviar ao ERP" is disabled with "Corrija as quantidades marcadas para enviar.", and the list is not saved. The text is not the prototype's, because the case is different. A quantity typed in the search, or a sum, above 9999 becomes a line marked the same way.

### Adding and editing items

- Adding checks the quantity, sums into an existing line (the message shows the line's resulting quantity), and refuses a new line beyond 50 (RN-06); summing into an existing line still works with 50 lines.
- The prototype shows these messages as toasts. The portal has no toast component; they appear in a `Banner` under the search: information for the summed quantity, error for the invalid quantity and the 50-line limit. A `Banner` is announced to screen readers, as a toast would be.
- The search field uses the shared `TextField` with the visible label "Buscar produto por código ou descrição" and the same placeholder. The prototype shows only the placeholder under the heading "Adicionar produto"; `DESIGN.md` asks for a visible label.
- The search waits 300 ms after the last keystroke, as `customer-search.tsx` does, and shows at most 8 of the 20 products the API returns.
- **The search does not page (PM decision on the review of PR #20, 2026-12-03).** It is an autocomplete, an exception to the rule that every list pages. When the `total` of the products page is larger than the rows shown, it says "Mostrando <shown> de <total> produtos. Refine a busca para ver mais." under the results (not a prototype text).
- Each result row names its product for screen readers: "Quantidade de <description>" and "Adicionar <description>", as the item table does, so the eight fields and buttons are not eight "Quantidade" and "Adicionar".

### Credit box and the over-limit case

- "Disponível após o pedido" in red and bold when negative, with the minus sign from `formatMoney`.
- **Difference from the prototype:** the prototype disables "Enviar ao ERP" when the total is above the available limit. The task keeps it enabled and shows "Acima do limite disponível: o envio será barrado." in an error `Banner`: the server checks the credit at submission and records `BLOQUEADO_POR_CREDITO` for FRONT-16 (US-006, RN-03). The prototype marks this part as pending design.
- The bar shows the total against the available limit, full and in the error color when the total is above it. It is a new shared component, `UsageBar`, hidden from screen readers, because the numbers are already written next to it.
- "Enviar ao ERP" is disabled with no items ("Adicione pelo menos um item para enviar.") or an invalid quantity ("Corrija as quantidades marcadas para enviar."), texts chosen by the developer on 2026-12-01. Since the review of PR #20 (2026-12-03) it is also disabled after a failed save ("O rascunho não foi salvo. Resolva o erro para enviar.") and while a change waits to be saved ("Aguarde o rascunho ser salvo para enviar."), so the order handed over is the one on screen. The same rule applies to "Enviar" in the phone bar.

### Actions

- "Enviar ao ERP" calls `onSend(order)`, the hand-off point FRONT-05 implements. In this change the route passes a function that does nothing yet.
- "Salvar rascunho e sair" sends pending changes, waits for the answer, and goes to `/pedidos` for VENDEDOR and to `/clientes/<id>` for GERENTE, who has no `/pedidos` until FRONT-17. When the save fails, the person stays with the save error.
- **Leaving with an invalid quantity (review of PR #20, 2026-12-03).** The first version left without saving when a quantity was invalid, because the server would refuse the list: a product added less than 500 ms before emptying another line was lost without a word. Now the button does not leave: it says "Corrija as quantidades marcadas antes de sair." under itself (`FieldMessage`, announced) and focuses the first marked quantity on screen. Rejected: saving only the valid lines, because the person would find an order different from the one she left.

### Phone

- At 390 px the item table becomes stacked cards (`DataTable`), and a fixed bar at the bottom shows "Total <value>", "Disponível <value>", and "Enviar". As in the prototype, "Disponível" is the available limit, not the amount after the order.

### Access

- `/pedidos/:id/editar` is added to the extra paths of VENDEDOR and GERENTE in `role-access.ts`; VENDEDOR already reaches it under its "Meus pedidos" entry. GERENTE does not get `/pedidos` (FRONT-17). FINANCEIRO and ADMINISTRADOR stay without access.

### Shared additions

- `src/shared/lib/format-time.ts`: `formatTime(timestamp)` gives "HH:MM" in Recife time, next to `formatDateTime`.
- `src/shared/components/ui/usage-bar.tsx`: the bar of the credit box.
- `src/shared/testing/msw/handlers.ts`: quiet defaults for `/produtos` (an empty page) and `/pedidos` (404), overridden by the tests that care.

## Files compared with the task

The files the task names, all delivered:

- `openspec/changes/add-new-order-screen/`: proposal, design, the `orders` spec, and tasks.
- `src/features/orders/`, generated with `pnpm gen:feature orders`: `types/orders.ts` (kept, with the BACK-06 schemas and their source commit) and `queries/orders-query.ts` (kept, with the order and product-search options); `api/get-orders.ts` and its generated tests stay for FRONT-06; `components/orders-card.tsx` and its test were deleted.
- `src/app/router.tsx`, `src/app/routes/new-order-page.tsx` (the placeholder replaced), and the new `src/app/routes/edit-order-page.tsx`.
- `src/features/auth/types/role-access.ts` and `role-access.test.ts`, with VENDEDOR, GERENTE, and FINANCEIRO.
- `src/shared/testing/msw/handlers.ts`, with `/produtos` and `/pedidos`.
- `e2e/new-order.spec.ts`.
- `docs/changes/add-new-order-screen.md` and the index of `docs/changes/README.md`.
- The Sprint 1 leftovers: the three earlier changes archived under `openspec/changes/archive/2026-12-02-*`, their specs synced to `openspec/specs/`, their summaries pointing to the archive, and `docs/adr/ADR-001-design-system.md` pointing to the archived change.

Beyond the task's list, and why:

- `src/app/routes/customer-pages.test.tsx` (named by the task as outside its tree): it clicked "+ Novo pedido" and expected the title "Novo pedido". The page now opens the draft and lands on `/pedidos/<id>/editar`, so the test answers `POST /pedidos` and `GET /pedidos/<id>` and checks the new title and address.
- `src/app/routes/order-pages.test.tsx`: the routing scenarios (address replaced, reload without a new draft, access by role, where "Salvar rascunho e sair" leads).
- `src/features/orders/api/open-order-draft.ts`, `get-order.ts`, `save-order-items.ts`, and `search-products.ts`: one call each, as the architecture asks.
- `src/features/orders/components/`: `order-draft-opener.tsx`, `order-editor.tsx`, `product-search.tsx`, `order-items-table.tsx`, `order-summary.tsx`, and `order-phone-bar.tsx`, the parts of the screen.
- `src/features/orders/types/order-lines.ts` (rules of the lines being edited and the save-error texts by code) and `order-messages.ts` (the screen texts).
- `src/features/orders/__tests__/`: `orders-api.test.ts`, `order-draft-opener.test.tsx`, `order-editor.test.tsx`, the fixtures `order-test-data.ts`, and the render helper `render-order.tsx`.
- `src/shared/lib/format-time.ts` and `src/shared/components/ui/usage-bar.tsx`, with their tests: the save time "HH:MM" in Recife and the bar of the credit box, shared because they are not specific to orders.

## Hand-off notes (review of PR #20, 2026-12-03)

- **FRONT-05:** `onSend(order)` is enabled only when the lines on screen are saved (no pending change, no failed save), so `order` is the server's answer for what the person sees. The submission must still send exactly what is on screen: if the flow ever enables sending earlier, `onSend` must wait for the save in progress or force one, and send only after it succeeds.
- **FRONT-06:** the order schemas in `types/orders.ts` are `orderSchema`, `orderItemSchema`, `orderCreditSchema` (the order's credit; there is no `CreditPosition` in `orders`, that name belongs to the `customers` feature), and `orderStatusChangeSchema`, with the types `Order` and `OrderItem`.

## Risks / Trade-offs

- [Items typed and not yet saved are lost on reload or when closing the tab] → Saving runs 500 ms after each change, and "Salvar rascunho e sair" waits for the save.
- [The prototype's over-limit design is pending] → FRONT-05 and FRONT-16 own the final flow; this screen only warns.

## Migration Plan

Not applicable: a new screen and route, with no stored data in the browser.
