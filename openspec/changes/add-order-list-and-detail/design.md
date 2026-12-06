## Context

FRONT-05 (`add-order-submission-states`, pull request #21, not merged yet) created the minimal order page `/pedidos/:id` and the order query with polling while the order is in `ENVIANDO`. `GET /pedidos/{id}` (BACK-06, `develop`) already returns the items, the salesperson, who created the order, and the history (`de`, `para`, `usuario`, `motivo`, `em`). BACK-10 (`backend-pta-squad-safira` PR #41, contract only, open; the squad manager merges it on 2026-12-04) publishes `GET /pedidos`:

- Optional query `cliente`, `clienteId`, `status`, `vendedor`, `pagina` (1 to 10000); any other parameter answers 400. The first commits of the PR named the client filter `busca` and the salesperson filter `codigoVendedor`; commit `e244b39` ("align GET /pedidos contract with the BACK-10 card") renamed them and added `clienteId`, which the BACK-10 owner had confirmed on 2026-12-03 for the client profile.
- `cliente` is "contains" on the server, by the client's company name, ERP code, or CNPJ, with no tolerance to typing mistakes; `%` and `_` are literal. An empty or blank value is the same as not sending it.
- `status` takes one value of the order status enum.
- `vendedor` is a salesperson code, only for the sales manager and finance. `GET /pedidos/vendedores` lists the codes and names (the name may be null) for FRONT-17.
- Answer `{ itens, total, pagina, tamanhoPagina }`, `tamanhoPagina` always 25, like `GET /clientes`. Fixed order: `criadoEm` descending, ties by `id` ascending. A page after the last answers 200 with no items, the real total, and the page asked.
- Each item: `id`, `numero`, `cliente { id, codigoErp, razaoSocial }`, `vendedor { codigoVendedor, nome }` (`nome` may be null), `criadoEm`, `status`, `numeroErp` (null until the ERP answers), `totalCentavos`, `criadoPor { id, nome }`.
- 400, 401, and 403 have no published body.

The client profile already receives `ultimoPedidoEm` (BACK-05, always null until BACK-10 fills it) and shows a placeholder for its orders.

## Goals / Non-Goals

**Goals:**

- The salesperson finds any order of her portfolio by client or status and sees its ERP number and full history without asking anyone (US-009, RN-12).
- The list can receive FRONT-17's salesperson filter and column without being rewritten.

**Non-Goals:**

- The sales manager and finance list (FRONT-17), the finance flow (FRONT-16), and the triage origin (Sprint 3).
- Searching or sorting orders in the browser.

## Decisions

- **Search on the server, not with Fuse.js.** The client list loads the whole portfolio once and searches it in the browser with Fuse.js (ADR-002), because it has about 120 clients. Orders grow without limit and come in pages of 25, so only the server can search them; the filter text goes to `cliente` as typed (trimmed). Alternative: load every page and use Fuse.js like the clients; rejected because the order count grows every day and the contract already searches by name, code, and CNPJ.
- **Filters and page in the address** (`busca`, `status`, `pagina`), like the client list, whose term is also `busca`; only the request to the API names it `cliente`, so a reload, a shared link, and "← Voltar" from an order keep them. The address is the single source of truth; the query key of TanStack Query is built from it. A new filter removes `pagina`. The client field waits 300 ms after the last key, the same pause as the client search.
- **The list is always read again when shown** (`staleTime: 0` in its query options), while the rest of the portal keeps the 60 s default: the send and the editor only update the open order, and a list a minute old would show a sent order as a draft. Alternative: invalidating the list after each save and send; rejected because more places change orders (FRONT-16, triage), and each would have to remember it.
- **The previous page stays while the next one loads** (`placeholderData` of TanStack Query), so the list never leaves the screen on a page change, the focus can move to "Página <n> de <total>." when the new page arrives, and the clicked link is not lost. The first load and a retry after a failure show "Carregando pedidos…".
- **Typing replaces the address; the status adds a history entry**, like the client search. A term equal to the current one, spaces at the ends aside, changes nothing, and the address keeps it trimmed. The field follows the address only when nothing typed is waiting for the pause, so a key typed while the address changes is not lost.
- **Page limit.** A page above 10000, the contract's maximum, reads as 10000 and then as the last page, so a huge number never reaches the API as `1e+20`.
- **The date column formats the day directly** in Recife time, so any precision of `criadoEm` the contract accepts is shown, instead of cutting the text of the date and time. It reads the date with `parseAbsolute`, as `AGENTS.md` asks for API dates, after cutting the fraction of a second to three digits: the contract (`z.iso.datetime({ offset: true })`) accepts any number of digits, while `parseAbsolute` accepts at most three and throws on more ("2026-12-02T17:10:00.123456Z"). Cutting below the millisecond never changes the day. Alternative: `Date.parse` alone (the first version); rejected in the review of PR #22 because it skips the check of `parseAbsolute`. Alternative: widen `parseAbsolute` in `shared/lib`; left out because it changes every caller for a case only this list has met.
- **Client term up to 100 characters.** The contract caps `cliente` at 100 characters and answers 400 above it, which would leave the list on the load error and "Tentar de novo" failing every time. The field has `maxLength={100}`, and `getOrders` cuts the trimmed term to 100 characters, because the term can also come from the address (a shared or edited link). Found in the review of PR #22.
- **Link over the row, with a trade-off.** Text in a row cannot be selected with the mouse, since a press there opens the order; the ERP number and the total stay readable and are on the order page. The link's area depends on `position: relative` on table rows; the e2e checks it on Chromium only, so it is also checked by hand on Safari (iPhone) once the BACK-10 route can answer the list (task 6.3).
- **Only the parameters with a value are sent.** A blank term, "Todos os status", and page 1 are left out of the request, because the contract answers 400 to unknown parameters and treats blank as absent; the request never carries a page size.
- **Page after the last.** The contract answers it with no items and the real total; the portal then replaces the address with the last page (`ceil(total / 25)`), as the client list does for a page out of range. With a total of 0, it stays on page 1 and shows the empty state.
- **Schemas copied from the contract.** `orderListItemSchema` and `orderListPageSchema` in `features/orders/types/orders.ts` are copied from `openapi.json` of PR #41 and cite its commit, like the other order schemas; they are checked again against PR #41 before each pull request, because the contract is still in review. The placeholder `ordersSchema = orderSchema` left by the boilerplate is replaced.
- **Salesperson column ready for FRONT-17.** `order-list.tsx` takes a `showSeller` prop, false by default, that adds the "Vendedor" column after "Cliente" (`vendedor.nome`, or `codigoVendedor` when the name is null). The filters component has no salesperson filter; FRONT-17 adds it with `vendedor`.
- **Whole row opens the order.** The order number is a `Link` to `/pedidos/<id>` whose clickable area covers the row (a positioned pseudo-element), so the row works with a pointer and the link with the keyboard and screen readers, without a click handler on `<tr>`. The phone card does the same.
- **Status names in one place.** The status select cannot hold chips, so the chip texts moved to `shared/lib/status-labels.ts`, used by the chip and by the select; no status is written by hand in the orders feature.
- **`rowClassName` in `DataTable`.** The shared table gained an optional class for each row and phone card (`relative` here), so the order link can cover the row without a click handler; the other tables are unchanged.
- **"← Voltar" returns to where the person came from.** The list passes its address (path and query) in the navigation state; the order page uses it and, without it, goes to the profile of the order's client (`/clientes` when the order is not found). Every role that opens the order page (salesperson and sales manager) also opens the profile, while the sales manager has no `/pedidos` until FRONT-17; the salesperson who came from a profile goes back to it. Found in the review of part 2 (the first version fell back to `/pedidos`, a page the sales manager cannot open); decided without the squad manager because of the deadline, open to review. A link to the previous address keeps the filters even after a reload of the order page, which `navigate(-1)` would not.
- **Banners by status** use the existing `Banner` in its information tone (it has only information and error; red stays for errors, `DESIGN.md`): `RASCUNHO` ("Rascunho salvo.") and `BLOQUEADO_POR_CREDITO` ("Pedido barrado: crédito insuficiente.") carry "Continuar montando" (the button FRONT-05 shows for every editable status moves into the banner), and `ERRO_DE_ENVIO` and `ENVIANDO` keep FRONT-05's submission panel. `RECUSADO` gets its banner in FRONT-16.
- **History sorted by date in the portal.** The API lists the newest change first (FRONT-04 hand-off), but the page sorts by `em` descending so it does not depend on it, the same reason FRONT-05 counts the 3 minutes by date.
- **"Nº no ERP: <numero>"** with a colon, as the card asks, instead of FRONT-05's definition list without it.
- **Client profile orders in `features/customers`.** `api/get-customer-orders.ts` calls `GET /pedidos?clienteId=<id>` with its own schema in `types/customer.ts`, because a feature does not import another. It shows the first five of the first page (the contract has no page size) and the total. `clienteId` is published in PR #41 (commit `e244b39`) and implemented in PR #42 (`feat/myOrdersImpl`); the MSW handler follows the contract. For a client outside the portfolio the API answers an empty page, not 404 (BACK-10 hand-off, 2026-12-04), so the block shows "Nenhum pedido no portal ainda."; in practice a salesperson never reaches that profile, which already answers 404.
- **Last order date in UTC.** BACK-10 (PR #42) fills `ultimoPedidoEm` with the latest issue date of the client's titles, a day without time sent as midnight UTC ("2026-11-20T00:00:00.000Z"). The profile formats it as a calendar day in UTC; in Recife time (UTC-3) it would show the day before. Alternative: ask the API for a date without time; left out because the contract is in review and the change on the portal is one line. The other dates of the portal (orders, history) are real moments and stay in Recife time.
- **Texts the card does not give**, decided without the squad manager because of the deadline and open to review: "Nenhum pedido ainda." for an empty list with no filter (the card's "Nenhum pedido com esses filtros." would be wrong there); "Carregando pedidos…" and "Não foi possível carregar os pedidos. Tente de novo.", following the order page; "Mostrando os 5 mais recentes de <total>." and "Última compra em dd/mm/aaaa" in the profile. That last one first said "Último pedido em"; changed in review (Gabriel) because the date is the latest billed purchase from any origin (RN-17), so a client could show "Nenhum pedido no portal ainda." next to a recent "Último pedido".
- **New texts in `types/order-messages.ts`**, as FRONT-04 and FRONT-05 did.
- **Read-only items in their own component.** `order-lines-summary.tsx` shows "Itens" with the shared `DataTable` (cards at 390 px) and the "Total" line; the editor keeps `order-items-table.tsx`, which edits quantities. An order without items says "Nenhum item no pedido." (not in the card; decided by the developer on 2026-12-04, open to review).
- **One reader for the API dates of orders.** `apiTimestamp` in `shared/lib/datetime.ts`, next to `parseAbsolute`, cuts the fraction of a second to milliseconds and calls `parseAbsolute`, for the list's date, the history's date and time, and the client profile. It first lived in `features/orders/lib/api-timestamp.ts` with a copy in `customer-orders.tsx`; moved to `shared` in review (Gabriel), as AGENTS.md asks for code two features need.
- **The way back survives the notice.** The order page drops the send notice from the navigation state at once; it now keeps `from` there, so "← Voltar" still returns to the list after a reload. Only an address of the order list (`/pedidos` or `/pedidos?…`) is accepted as `from`.
- **The profile's orders are read again whenever the profile is shown** (`staleTime: 0`), for the same reason as the list.
- **Finance sees the profile's orders without links.** Finance opens client profiles but not `/pedidos/:id` (`role-access.ts`) until FRONT-16 gives it the order; a link would lead to "Você não tem acesso a esta página". `CustomerOrders` takes `linkOrders`, which the profile page sets for the salesperson and the sales manager. Found in the review of part 2; decided without the squad manager because of the deadline, open to review.
- **"Nenhum item no pedido."** is now in the spec ("Order without items") and tested, as the review of part 2 asked.

## Risks / Trade-offs

- [PR #41 may change in review, as it did on 2026-12-04 (`busca` became `cliente`)] → The schemas cite the commit they copy and tasks 3.5 and 5.0 compare them before each pull request; the profile block is the last part built.
- [The route of BACK-10 is not merged (`feat/myOrdersImpl`)] → The list works with MSW; the "Pronto quando" check with the local back end is recorded as pending until the route is in `develop`.
- [FRONT-05 is not merged] → This change starts from its branch, as the squad agreed for dependent tasks, and the pull requests target `develop`.
- [Two pull requests for one change] → The card asks for the list first so FRONT-17 can start: the first pull request carries the whole SDD and the list (tasks 2 and 3 of the list); the second carries the order page and the profile, and the consolidation.

## Migration Plan

No data migration. The placeholder of `/pedidos` and of the profile block are replaced.

## Open Questions

None. `ultimoPedidoEm` stays in BACK-10 and comes as a day at midnight UTC (PR #42, 2026-12-04); see "Last order date in UTC".
