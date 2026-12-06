## ADDED Requirements

### Requirement: Order list

`/pedidos` SHALL show the title "Meus pedidos" and the text "Os pedidos dos seus clientes, do mais recente para o mais antigo." It SHALL list the orders the API returns for the signed-in user (RN-08), in the order the API returns them, which is fixed: the most recent first. Each order SHALL show the columns Pedido ("#<numero>"), Cliente (company name), Data (`dd/mm/aaaa`, Recife time), Status (status chip), Nº ERP ("—" when the order has none), and Total (in reais). Choosing an order anywhere in its row SHALL open `/pedidos/<id>`, and the order number SHALL be a link reachable with the keyboard. Every time the list is shown it SHALL ask the API again, so an order created, saved, or sent a moment ago shows its current status. The list MUST NOT offer sorting and MUST NOT show the "Vendedor" column.

#### Scenario: Orders of the portfolio

- **WHEN** salesperson Patrícia opens "Meus pedidos" and the API returns order 12 of "Construtora Exemplo Ltda", created on 02/12/2026 14:10 in Recife, in `ENVIADO_AO_ERP` with ERP number P-1001 and a total of 1234560 cents
- **THEN** the list shows "#12", "Construtora Exemplo Ltda", "02/12/2026", the chip "Enviado ao ERP", "P-1001", and "R$ 12.345,60"

#### Scenario: Date with more precision

- **WHEN** the API returns the creation time "2026-12-02T17:10:00.123456Z"
- **THEN** the list shows "02/12/2026"

#### Scenario: Back to the list after a send

- **WHEN** the salesperson opens "Meus pedidos", opens draft 12, sends it, and comes back to the list less than a minute later
- **THEN** the list asks the API again and shows order 12 as "Enviado ao ERP"

#### Scenario: Order without ERP number

- **WHEN** an order of the list has no ERP number
- **THEN** its Nº ERP column shows "—"

#### Scenario: Server order kept

- **WHEN** the API returns order 15 before order 12
- **THEN** the list shows order 15 above order 12

#### Scenario: Row opens the order

- **WHEN** the salesperson chooses the row of order 12
- **THEN** the portal opens `/pedidos/<id>` of order 12

#### Scenario: Keyboard

- **WHEN** the salesperson reaches "#12" with Tab and presses Enter
- **THEN** the portal opens `/pedidos/<id>` of order 12

#### Scenario: No salesperson column

- **WHEN** the salesperson opens "Meus pedidos"
- **THEN** the list has no "Vendedor" column and no "Todos os vendedores" filter

### Requirement: Order list filters

The list SHALL have the field "Filtrar por cliente" and the select "Todos os status" with the options "Todos os status" and the eight statuses by their chip labels. The client filter SHALL be searched by the server (company name, code, or CNPJ, containing the term), 300 ms after the person stops typing, and sent to the API as `cliente`. A filter that is empty or only spaces MUST NOT be sent; the portal MUST NOT send any query parameter besides `cliente`, `status`, and `pagina`. The filters SHALL be kept in the address (the term as `busca`, like the client list), without spaces at the ends of the term, so reloading, sharing, or coming back from an order shows the same filters. Typing a new term SHALL replace the address instead of adding a history entry for each pause. A new filter SHALL go back to the first page; an edit that leaves the term the same, spaces at the ends aside, MUST NOT change the page nor ask the API again. Text typed while an earlier term is being applied MUST be kept in the field and searched. A status in the address that is not one of the eight SHALL read as "Todos os status". The client field SHALL accept at most 100 characters, the contract's limit for `cliente`, and the term sent as `cliente` MUST NOT pass 100 characters, even when it comes from the address, so a long pasted text never leaves the list on the load error.

#### Scenario: Filter by client

- **WHEN** the salesperson types "constru" in "Filtrar por cliente"
- **THEN** the portal asks the API with `cliente=constru`, shows the orders it returns, and the address has `busca=constru`

#### Scenario: Filter by status

- **WHEN** the salesperson chooses "Erro de envio"
- **THEN** the portal asks the API with `status=ERRO_DE_ENVIO` and the address has `status=ERRO_DE_ENVIO`

#### Scenario: Both filters

- **WHEN** the salesperson types "constru" and chooses "Enviado ao ERP"
- **THEN** the portal asks the API with `cliente=constru` and `status=ENVIADO_AO_ERP`

#### Scenario: Empty filter not sent

- **WHEN** the salesperson clears "Filtrar por cliente" or leaves only spaces, and chooses "Todos os status"
- **THEN** the portal asks the API without `cliente` and without `status`

#### Scenario: New filter goes back to the first page

- **WHEN** the salesperson is on page 3 and chooses "Rascunho"
- **THEN** the list shows the first page of the drafts and the address has no `pagina`

#### Scenario: Same term with spaces

- **WHEN** the salesperson is on page 3 of "constru" and adds a space at the end of the term
- **THEN** the list stays on page 3, the address keeps `busca=constru`, and the API is not asked again

#### Scenario: Typing while the address changes

- **WHEN** the search for "ab" is being applied and the person types "c"
- **THEN** the field keeps "abc" and the portal then asks the API with `cliente=abc`

#### Scenario: Coming back from an order

- **WHEN** the salesperson filtered "constru" and "Enviado ao ERP", opened an order, and used "← Voltar"
- **THEN** the field shows "constru", the select shows "Enviado ao ERP", and the list shows the same orders

#### Scenario: Term longer than the contract

- **WHEN** the salesperson pastes a text of 150 characters in "Filtrar por cliente", or opens `/pedidos` with a `busca` of 150 characters
- **THEN** the portal asks the API with `cliente` holding the first 100 characters and shows the orders it returns, not "Não foi possível carregar os pedidos"

#### Scenario: Unknown status in the address

- **WHEN** the salesperson opens `/pedidos?status=QUALQUER`
- **THEN** the select shows "Todos os status" and the portal asks the API without `status`

### Requirement: Order list in pages of 25

The list SHALL show the page the API returns, of at most 25 orders. When the API reports more than 25 orders, it SHALL show the design system's pagination; with 25 or fewer it SHALL not. The page SHALL be kept in the address (`pagina`). A page number that is not a whole number of 1 or more SHALL show the first page; a page after the last, or above 10000 (the contract's limit), SHALL show the last page, which is page 1 when there is no order. After a page change the list SHALL stay on the screen until the new page arrives, and the focus SHALL go to the top of the new page, where screen readers hear "Página <n> de <total>.".

#### Scenario: Next page

- **WHEN** the API reports 60 orders and the salesperson chooses "Próxima" on page 1
- **THEN** the portal asks the API with `pagina=2`, page 2 is marked as current, and the address has `pagina=2`

#### Scenario: One page only

- **WHEN** the API reports 18 orders
- **THEN** the list shows the 18 orders and no pagination

#### Scenario: Page after the last

- **WHEN** the salesperson opens `/pedidos?pagina=9` and the API answers that page with no orders and a total of 60
- **THEN** the list shows page 3 and the address has `pagina=3`

#### Scenario: Page after the last with no order

- **WHEN** the salesperson opens `/pedidos?pagina=9` and there is no order
- **THEN** the address becomes `/pedidos` and the list shows "Nenhum pedido ainda."

#### Scenario: Very large page number

- **WHEN** the salesperson opens `/pedidos?pagina=99999999999999999999` and the API reports 60 orders
- **THEN** the portal never asks for a page above 10000, and the list shows page 3

#### Scenario: Focus after a page change

- **WHEN** a keyboard user chooses "Próxima" on page 1 of 3
- **THEN** the focus goes to "Página 2 de 3." at the top of the list

#### Scenario: Page number out of range

- **WHEN** the salesperson opens `/pedidos?pagina=0` or `/pedidos?pagina=abc`
- **THEN** the portal asks the API for page 1

### Requirement: Order list states

While the orders load, the list SHALL show "Carregando pedidos…". When the API returns no order and a filter is in use, it SHALL show "Nenhum pedido com esses filtros."; with no filter, "Nenhum pedido ainda.". On a failure, it SHALL show "Não foi possível carregar os pedidos. Tente de novo." with "Tentar de novo", keeping the filters; while it asks again it SHALL show "Carregando pedidos…".

#### Scenario: No order with the filters

- **WHEN** the salesperson filters "Recusado" and the API returns no order
- **THEN** the list shows "Nenhum pedido com esses filtros."

#### Scenario: No order at all

- **WHEN** the API returns no order and no filter is in use
- **THEN** the list shows "Nenhum pedido ainda."

#### Scenario: Load failure

- **WHEN** the API answers 500 or 403
- **THEN** the list shows "Não foi possível carregar os pedidos. Tente de novo." and "Tentar de novo", and choosing it shows "Carregando pedidos…" and asks the API again with the same filters

### Requirement: Order list at phone width

At 390 px the list SHALL show each order as a card with the same information, the filters one above the other, and nothing that needs horizontal scrolling.

#### Scenario: Phone width

- **WHEN** the salesperson opens "Meus pedidos" at 390 px width
- **THEN** each order is a card with "#<numero>", the client, the date, the status chip, the ERP number, and the total, and the page has no horizontal scrolling

### Requirement: Order detail items

The order page SHALL show the table "Itens" with the columns Código, Produto, Qtd ("<quantidade> <unidade>"), Preço, and Subtotal, one line per item as returned by the API, and a "Total" line with the order total in reais, as returned by the API. An order without items SHALL say "Nenhum item no pedido." in place of the table, with the "Total" line.

#### Scenario: Items of a sent order

- **WHEN** the person opens order 12 with 10 units of "CB-2.5 Cabo flexível 2,5 mm" in "RL" at 18990 cents, subtotal 189900, and a total of 189900 cents
- **THEN** the "Itens" table shows "CB-2.5", "Cabo flexível 2,5 mm", "10 RL", "R$ 189,90", "R$ 1.899,00", and the line "Total" with "R$ 1.899,00"

#### Scenario: Order without items

- **WHEN** the person opens a draft without items
- **THEN** the page shows "Nenhum item no pedido." with no "Itens" table, and the line "Total" with "R$ 0,00"

### Requirement: Order status history

The order page SHALL show "Histórico de status" with every change of the order, from the most recent to the oldest by date. Each change SHALL show the new status as a status chip, "de" followed by the previous status as a status chip (only when there is a previous status), the date and time as "dd/mm/aaaa hh:mm" in Recife time followed by " · " and the name of the user who made the change, and the reason, when there is one. Statuses MUST be shown only by their chips.

#### Scenario: History of a sent order

- **WHEN** order 12 went from `RASCUNHO` to `ENVIANDO` on 02/12/2026 14:10 by Patrícia Lins, and from `ENVIANDO` to `ENVIADO_AO_ERP` on 02/12/2026 14:11 by Patrícia Lins with the reason "Nº ERP P-1001"
- **THEN** the history shows first "Enviado ao ERP", "de", "Enviando", "02/12/2026 14:11 · Patrícia Lins", and "Nº ERP P-1001", and then "Enviando", "de", "Rascunho", and "02/12/2026 14:10 · Patrícia Lins"

#### Scenario: Most recent first whatever the API order

- **WHEN** the API lists the oldest change first
- **THEN** the history still shows the most recent change first

#### Scenario: First change without previous status

- **WHEN** a change has no previous status
- **THEN** it shows the new status chip without "de"

## MODIFIED Requirements

### Requirement: Order page

`/pedidos/<id>` SHALL show "← Voltar", which goes back to the list with the filters and page the person came from, or to the profile of the order's client when the person did not come from the list, because every role that opens the order page also opens the profile, while the sales manager has no list yet (FRONT-17). It SHALL show "Pedido #<numero>" with the order status as a status chip, "Nº no ERP: <numeroErp>" only when the order has one, and the line "<cliente> · <vendedor> · Montado no portal", where the client's company name links to the client's profile and the salesperson is the salesperson of the client's portfolio (the name, or the code when the name is missing). It SHALL show the success notice after a send, only once: reloading the page or coming back to it through the browser history MUST NOT show it again, and going to another order's page MUST NOT show it there. By status, it SHALL show: in `RASCUNHO`, "Rascunho salvo." with "Continuar montando" linking to `/pedidos/<id>/editar`; in `BLOQUEADO_POR_CREDITO`, "Pedido barrado: crédito insuficiente." with "Continuar montando"; in `ERRO_DE_ENVIO`, the send error message with "Tentar de novo"; in `ENVIANDO`, the sending state. After the header it SHALL show the order items and the status history. While the order loads it SHALL show "Carregando pedido…"; when the API does not find it, "Pedido não encontrado." with "← Voltar"; on any other failure, "Não foi possível carregar o pedido. Tente de novo." with "Tentar de novo".

#### Scenario: Sent order

- **WHEN** the person opens `/pedidos/<id>` of order 12 in `ENVIADO_AO_ERP` with ERP number P-1001, client "Construtora Exemplo Ltda", and salesperson Patrícia Lins
- **THEN** the page shows "Pedido #12", the chip "Enviado ao ERP", "Nº no ERP: P-1001", and "Construtora Exemplo Ltda · Patrícia Lins · Montado no portal"

#### Scenario: Salesperson without name

- **WHEN** the order's salesperson has code "PATRICIA" and no name
- **THEN** the line shows "PATRICIA" in the salesperson's place

#### Scenario: Back to the list

- **WHEN** the person came from `/pedidos?status=ENVIADO_AO_ERP&pagina=2` and chooses "← Voltar"
- **THEN** the portal opens `/pedidos?status=ENVIADO_AO_ERP&pagina=2`

#### Scenario: Back without a list

- **WHEN** the person opened the order page of a "Construtora Exemplo Ltda" order from the client profile, after a send, or directly, and chooses "← Voltar"
- **THEN** the portal opens the profile of "Construtora Exemplo Ltda"

#### Scenario: Back from an address outside the order list

- **WHEN** the way back the page received is not an address of the order list (`/pedidos` or `/pedidos?…`), for example `https://evil.example/pedidos`, `//evil.example/pedidos`, or `/usuarios`, and the person chooses "← Voltar"
- **THEN** the portal opens the profile of the order's client, never that address

#### Scenario: Back for the sales manager

- **WHEN** the sales manager opens an order from the client profile and chooses "← Voltar"
- **THEN** the portal opens the client profile, a page she may open, and not `/pedidos`

#### Scenario: Notice shown once

- **WHEN** the person lands on `/pedidos/<id>` after a send and reloads the page
- **THEN** the page no longer shows "Pedido enviado ao ERP: nº <numeroErp>"

#### Scenario: Notice not carried to another order

- **WHEN** the person lands on `/pedidos/<id>` after a send and then opens the page of another order
- **THEN** the other order's page does not show "Pedido enviado ao ERP: nº <numeroErp>"

#### Scenario: Order without ERP number

- **WHEN** the order has no ERP number
- **THEN** the page does not show "Nº no ERP"

#### Scenario: Draft order

- **WHEN** the person opens `/pedidos/<id>` of an order in `RASCUNHO`
- **THEN** the page shows "Rascunho salvo." and "Continuar montando" linking to `/pedidos/<id>/editar`

#### Scenario: Order blocked by credit

- **WHEN** the person opens `/pedidos/<id>` of an order in `BLOQUEADO_POR_CREDITO`
- **THEN** the page shows "Pedido barrado: crédito insuficiente." and "Continuar montando" linking to `/pedidos/<id>/editar`

#### Scenario: Order with a send error

- **WHEN** the person opens `/pedidos/<id>` of an order in `ERRO_DE_ENVIO`
- **THEN** the page shows the send error message and "Tentar de novo", and no "Continuar montando"

#### Scenario: Status without banner

- **WHEN** the person opens `/pedidos/<id>` of an order in `ENVIADO_AO_ERP`, `AGUARDANDO_FINANCEIRO`, `APROVADO`, or `RECUSADO`
- **THEN** the page shows no status banner and no "Continuar montando"

#### Scenario: Order not found

- **WHEN** the API answers 404 for the order
- **THEN** the page shows "Pedido não encontrado." and "← Voltar", which goes back to the list the person came from or, without one, to `/clientes`
