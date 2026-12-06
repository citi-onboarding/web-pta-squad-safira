## ADDED Requirements

### Requirement: Order access by role

VENDEDOR and GERENTE SHALL be able to open `/pedidos`, `/pedidos/novo`, `/pedidos/<id>`, `/pedidos/<id>/editar`. FINANCEIRO SHALL be able to open `/pedidos` and `/pedidos/<id>` for consultation and MUST see access denied on `/pedidos/novo` and `/pedidos/<id>/editar`. ADMINISTRADOR MUST see access denied on all four addresses.

#### Scenario: Salesperson or sales manager opens an order screen

- **WHEN** a salesperson or a sales manager opens `/pedidos/novo` or `/pedidos/<id>/editar`
- **THEN** the portal does not show the access denied message

#### Scenario: Salesperson or sales manager opens an order page

- **WHEN** a salesperson or a sales manager opens `/pedidos/<id>`
- **THEN** the portal does not show the access denied message

#### Scenario: Sales manager opens the order list

- **WHEN** a sales manager opens `/pedidos`
- **THEN** the portal shows "Pedidos"

#### Scenario: Finance visits order routes

- **WHEN** a finance user opens the list, detail, new order address, and edit address
- **THEN** the list and detail are available while the new and edit addresses show access denied

#### Scenario: Administrator opens an order address

- **WHEN** an administrator opens the list, detail, new order address, or edit address
- **THEN** the portal shows "Você não tem acesso a esta página"

## MODIFIED Requirements

### Requirement: Order list

For VENDEDOR, `/pedidos` SHALL show the title "Meus pedidos" and the text "Os pedidos dos seus clientes, do mais recente para o mais antigo." For GERENTE and FINANCEIRO, the title SHALL be "Pedidos" and the text SHALL be "Pedidos de todos os vendedores." It SHALL list the orders the API returns for the signed-in user (RN-08), in the order the API returns them, which is fixed: the most recent first. Each order SHALL show the columns Pedido ("#<numero>"), Cliente (company name), Data (`dd/mm/aaaa`, Recife time), Status (status chip), Nº ERP ("—" when the order has none), and Total (in reais). Choosing an order anywhere in its row SHALL open `/pedidos/<id>`, and the order number SHALL be a link reachable with the keyboard. Every time the list is shown it SHALL ask the API again, so an order created, saved, or sent a moment ago shows its current status. The list MUST NOT offer sorting. For GERENTE and FINANCEIRO, it SHALL show the portfolio salesperson between Cliente and Data on desktop and on each 390 px card, using the name or the code when no name is available. The salesperson field and filter MUST NOT be shown to VENDEDOR.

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

#### Scenario: Manager and finance view all portfolios

- **WHEN** GERENTE or FINANCEIRO opens the list without filters
- **THEN** the list displays all orders returned by the API with the salesperson field

#### Scenario: Salesperson's list

- **WHEN** VENDEDOR opens the list, including an address with a seller parameter
- **THEN** the page shows "Meus pedidos" and omits the salesperson field, filter, and options request. The order request omits the seller code.

### Requirement: Order list filters

The list SHALL have the field "Filtrar por cliente" and the select "Todos os status" with the options "Todos os status" and the eight statuses by their chip labels. The client filter SHALL be searched by the server (company name, code, or CNPJ, containing the term), 300 ms after the person stops typing, and sent to the API as `cliente`. The portal MUST omit empty or whitespace-only filters and MUST send only `cliente`, `status`, `pagina`, and the `vendedor` parameter allowed for GERENTE and FINANCEIRO. The filters SHALL be kept in the address (the term as `busca`, like the client list), without spaces at the ends of the term, so reloading, sharing, or coming back from an order shows the same filters. Typing a new term SHALL replace the address instead of adding a history entry for each pause. A new filter SHALL go back to the first page; an edit that leaves the term the same, spaces at the ends aside, MUST NOT change the page nor ask the API again. Text typed while an earlier term is being applied MUST be kept in the field and searched. A status in the address that is not one of the eight SHALL read as "Todos os status". The client field SHALL accept at most 100 characters, the contract's limit for `cliente`, and the term sent as `cliente` MUST NOT pass 100 characters, even when it comes from the address, so a long pasted text never leaves the list on the load error.

GERENTE and FINANCEIRO SHALL have a "Todos os vendedores" option and SHALL use codes from `GET /pedidos/vendedores` as `vendedor` on `GET /pedidos`. The filter SHALL combine with client and status filters and stay in the list address. A new selection SHALL reset the page to 1. Choosing every salesperson SHALL omit `vendedor`. A failed options request SHALL keep the list usable and offer a retry. On a 390 px viewport, the retry action MUST provide a touch target at least 40 px high. Activating the retry SHALL move keyboard focus to "Filtrar por vendedor" before the request starts. If a successful options response omits the code already selected in the address, the portal SHALL keep it selected and label it "<code> (não consta nas opções)". The list SHALL continue to request the selected code until the person changes or clears the filter.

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

#### Scenario: Filter and return from an order

- **WHEN** the manager selects a salesperson while client and status filters are active, goes to page 2, opens an order, and uses "← Voltar"
- **THEN** the API receives the combined filters and the originating list address restores the filters and page

#### Scenario: Clear the salesperson filter

- **WHEN** the person selects "Todos os vendedores" on a later page of the filtered results
- **THEN** the list requests page 1 without `vendedor`

#### Scenario: Options cannot be loaded

- **WHEN** the salesperson options request fails
- **THEN** the list remains usable and the options can be retried

#### Scenario: Retry unavailable options on a phone

- **WHEN** the salesperson options are unavailable on a 390 px viewport
- **THEN** the retry action is at least 40 px high and can reload the options

#### Scenario: Keyboard focus during seller options retry

- **WHEN** the person activates "Recarregar vendedores" with the keyboard
- **THEN** focus moves to "Filtrar por vendedor" as the new request starts and stays there when the options arrive

#### Scenario: Seller in a shared link is absent from the options

- **WHEN** a manager or finance user opens a link with a valid seller code that the successful options response omits
- **THEN** the selector shows the code followed by "(não consta nas opções)" and keeps the code in the address and the request until the filter changes

### Requirement: Order page

`/pedidos/<id>` SHALL show "← Voltar", which goes back to the list with the filters and page the person came from, or to the profile of the order's client when the person did not come from the list. Only an address of the order list (`/pedidos` or `/pedidos?…`) counts as the list the person came from. It SHALL show "Pedido #<numero>" with the order status as a status chip, "Nº no ERP: <numeroErp>" only when the order has one, and the line "<cliente> · <vendedor> · Montado no portal", where the client's company name links to the client's profile and the salesperson is the salesperson of the client's portfolio (the name, or the code when the name is missing). It SHALL show the success notice after a send, only once: reloading the page or coming back to it through the browser history MUST NOT show it again, and going to another order's page MUST NOT show it there. In `RASCUNHO` it SHALL show "Rascunho salvo.", and in `BLOQUEADO_POR_CREDITO` it SHALL show "Pedido barrado: crédito insuficiente.". VENDEDOR and GERENTE SHALL also see "Continuar montando" linking to `/pedidos/<id>/editar` in those two states. In `ERRO_DE_ENVIO` and `ENVIANDO`, the page SHALL follow the role-specific submission status requirements. FINANCEIRO SHALL see order details and history. The portal MUST omit order editing, sending, and resend actions for FINANCEIRO. Any unavailable-product warning shown in read-only mode SHALL identify the affected products without removal or submission instructions. After the header it SHALL show the order items and the status history. While the order loads it SHALL show "Carregando pedido…"; when the API does not find it, "Pedido não encontrado." with "← Voltar"; on any other failure, "Não foi possível carregar o pedido. Tente de novo." with "Tentar de novo".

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

- **WHEN** a salesperson or sales manager opens `/pedidos/<id>` of an order in `RASCUNHO`
- **THEN** the page shows "Rascunho salvo." and "Continuar montando" linking to `/pedidos/<id>/editar`

#### Scenario: Order blocked by credit

- **WHEN** a salesperson or sales manager opens `/pedidos/<id>` of an order in `BLOQUEADO_POR_CREDITO`
- **THEN** the page shows "Pedido barrado: crédito insuficiente." and "Continuar montando" linking to `/pedidos/<id>/editar`

#### Scenario: Order with a send error

- **WHEN** a salesperson or sales manager opens `/pedidos/<id>` of an order in `ERRO_DE_ENVIO`
- **THEN** the page shows the send error message and "Tentar de novo", and no "Continuar montando"

#### Scenario: Status without banner

- **WHEN** the person opens `/pedidos/<id>` of an order in `ENVIADO_AO_ERP`, `AGUARDANDO_FINANCEIRO`, `APROVADO`, or `RECUSADO`
- **THEN** the page shows no status banner and no "Continuar montando"

#### Scenario: Order not found

- **WHEN** the API answers 404 for the order
- **THEN** the page shows "Pedido não encontrado." and "← Voltar", which goes back to the list the person came from or, without one, to `/clientes`

#### Scenario: Finance reads an editable or failed order

- **WHEN** a finance user opens an order in RASCUNHO, BLOQUEADO_POR_CREDITO, or ERRO_DE_ENVIO
- **THEN** the detail displays the order without an edit or submission action

#### Scenario: Finance reads an unavailable-product warning

- **WHEN** the read-only order detail displays a `PRODUTO_INDISPONIVEL` warning for one or more products still in the order
- **THEN** it says "Produto indisponível no ERP." for one product or "Produtos indisponíveis no ERP." for multiple products and lists each product with its ERP code, without instructions or controls to remove products or send the order again

### Requirement: Order being sent

An order in `ENVIANDO`, opened on the order screen or on the order page, SHALL show the sending state with its items locked and SHALL be read again every 3 seconds until its status changes. When the order has been in `ENVIANDO` for more than 3 minutes, counted from the time of its latest status change to `ENVIANDO` in the order's history and not from when the page opened, the screen SHALL say "O envio está demorando.". VENDEDOR and GERENTE SHALL also see "Tentar de novo", which sends the order again through the same submission. FINANCEIRO SHALL see the current sending status without retry controls or instructions to stay on the page. When the status changes, the screen SHALL follow it. For VENDEDOR and GERENTE, `ENVIADO_AO_ERP` goes to the order page with "Pedido enviado ao ERP: nº <numeroErp>", and `ERRO_DE_ENVIO` shows the send error message. The screen SHALL go to the order page once, even when a "Tentar de novo" answer and the status change arrive together. The time in `ENVIANDO` SHALL count from the most recent change to `ENVIANDO` in the history, whatever order the history is listed in. The time SHALL be measured by the server's clock, taken from the `Date` header of the API's answers, so a browser clock ahead or behind MUST NOT offer "Tentar de novo" early or late.

#### Scenario: Reload during a send

- **WHEN** the person opens `/pedidos/<id>/editar` and the API returns the order in `ENVIANDO`, entered 1 minute ago
- **THEN** the screen shows "Enviando ao ERP…" and "Não feche nem recarregue: o envio continua e não cria pedido em dobro.", the items are locked, and the portal reads the order again every 3 seconds

#### Scenario: The send finishes while waiting

- **WHEN** a salesperson or sales manager is viewing an order that is being read again every 3 seconds and the API returns it in `ENVIADO_AO_ERP` with ERP number P-1001
- **THEN** the portal stops reading it again, goes to `/pedidos/<id>`, and shows "Pedido enviado ao ERP: nº P-1001"

#### Scenario: Retry of a long send succeeds

- **WHEN** the order has been in `ENVIANDO` for 4 minutes, the person presses "Tentar de novo", and the API answers with the order in `ENVIADO_AO_ERP`
- **THEN** the portal goes to `/pedidos/<id>` once

#### Scenario: Browser clock ahead of the server

- **WHEN** the browser's clock is 5 minutes ahead of the server's and the order entered `ENVIANDO` 1 minute ago by the server's clock
- **THEN** the screen does not say "O envio está demorando."

#### Scenario: Send taking too long

- **WHEN** a salesperson or sales manager is viewing an order whose history shows it entered `ENVIANDO` 4 minutes ago and it is still in `ENVIANDO`
- **THEN** the screen says "O envio está demorando." and "Tentar de novo" sends the order again

### Requirement: Send error and retry

For VENDEDOR and GERENTE, an order in `ERRO_DE_ENVIO`, or a submission refused with `ERRO_DE_ENVIO`, SHALL show "Erro de envio. O ERP não confirmou o pedido. Use “Tentar de novo” em instantes.", the button "Tentar de novo", and "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica." The portal MUST NOT say that the order was not created in the ERP. "Tentar de novo" SHALL send the order again through the same submission, with the order's current total as `totalConfirmadoCentavos`, and show its outcome. For FINANCEIRO, an order in `ERRO_DE_ENVIO` SHALL show "Erro de envio. O ERP não confirmou o pedido." without resend instructions or controls.

#### Scenario: Send error

- **WHEN** the API refuses the submission with `ERRO_DE_ENVIO`
- **THEN** the screen shows "Erro de envio. O ERP não confirmou o pedido. Use “Tentar de novo” em instantes.", "Tentar de novo", and "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica.", and never "O pedido não foi criado no ERP"

#### Scenario: Retry succeeds

- **WHEN** the person presses "Tentar de novo" and the API answers with the order in `ENVIADO_AO_ERP` and ERP number P-1001
- **THEN** the portal shows the order page with "Pedido enviado ao ERP: nº P-1001"

#### Scenario: Refusal after an inconclusive reconciliation

- **WHEN** a retry is refused with a code that has its own message other than `ERRO_DE_ENVIO` and `ENVIO_NAO_PERMITIDO` (for example `ERP_RECUSOU`, `PRODUTO_INDISPONIVEL`, or `CREDITO_NAO_CONFERIDO`) and the order on screen is still in `ERRO_DE_ENVIO` with its items locked (BACK-08: the previous send could not be confirmed in the ERP)
- **THEN** the screen shows the refusal without asking for an edit ("O ERP recusou o pedido. Motivo: <motivo>." or "Produto indisponível no ERP." with the products and no "Remover"), followed by the send error message with "Tentar de novo" enabled

#### Scenario: Finance reads the submission error

- **WHEN** finance opens an order in ERRO_DE_ENVIO
- **THEN** the error reads "Erro de envio. O ERP não confirmou o pedido." and contains no resend instructions

### Requirement: Order actions

The screen SHALL offer "Enviar ao ERP" and "Salvar rascunho e sair". "Enviar ao ERP" SHALL be disabled only when the order has no items, with "Adicione pelo menos um item para enviar." next to it; when a quantity is invalid, with "Corrija as quantidades marcadas para enviar." next to it; when the last save failed, with "O rascunho não foi salvo. Resolva o erro para enviar." next to it; while a change is not saved yet, with "Aguarde o rascunho ser salvo para enviar." next to it; while a submission runs, as "Enviando ao ERP…"; or when the order is in `ERRO_DE_ENVIO`, with "Use “Tentar de novo” para reenviar o pedido." next to it. Pressing it SHALL send the saved order to the ERP as the requirement "Sending an order to the ERP" says. "Salvar rascunho e sair" SHALL save pending changes, wait for the answer, and then go to `/pedidos` for a salesperson or sales manager; when the save fails, the person SHALL stay on the screen with the save error. With an invalid quantity, "Salvar rascunho e sair" MUST NOT leave: the screen SHALL say "Corrija as quantidades marcadas antes de sair." under the button and move the focus to the first marked quantity.

#### Scenario: No items

- **WHEN** the order has no items
- **THEN** "Enviar ao ERP" is disabled and "Adicione pelo menos um item para enviar." is shown next to it

#### Scenario: Invalid quantity

- **WHEN** a line has an invalid quantity
- **THEN** "Enviar ao ERP" is disabled and "Corrija as quantidades marcadas para enviar." is shown next to it

#### Scenario: Change not saved yet

- **WHEN** the person changed a quantity and the portal has not had the API's answer for it yet
- **THEN** "Enviar ao ERP" is disabled and "Aguarde o rascunho ser salvo para enviar." is shown next to it

#### Scenario: Save failed

- **WHEN** the last save failed
- **THEN** "Enviar ao ERP" is disabled and "O rascunho não foi salvo. Resolva o erro para enviar." is shown next to it, until a save succeeds

#### Scenario: Order with a send error

- **WHEN** the order is in `ERRO_DE_ENVIO`
- **THEN** "Enviar ao ERP" is disabled and "Use “Tentar de novo” para reenviar o pedido." is shown next to it

#### Scenario: Send hands over

- **WHEN** the order has valid saved items and the person presses "Enviar ao ERP"
- **THEN** the portal sends the order to `POST /pedidos/<id>/enviar` once, with `totalConfirmadoCentavos` equal to the order total shown

#### Scenario: Salesperson saves and leaves

- **WHEN** a salesperson with a pending valid change presses "Salvar rascunho e sair"
- **THEN** the portal sends the change, waits for the answer, and only then goes to `/pedidos`

#### Scenario: Save before leaving fails

- **WHEN** the person presses "Salvar rascunho e sair" and the save fails
- **THEN** the portal stays on the screen and shows the save error

#### Scenario: Leaving with an invalid quantity

- **WHEN** the person adds a product, empties another line's quantity before the save, and presses "Salvar rascunho e sair"
- **THEN** the portal stays on the screen without sending the items, says "Corrija as quantidades marcadas antes de sair." under the button, and focuses the empty quantity; once corrected, "Salvar rascunho e sair" saves both lines and leaves

#### Scenario: Sales manager saves and leaves

- **WHEN** a sales manager presses "Salvar rascunho e sair"
- **THEN** pending changes are saved and the portal opens `/pedidos` with the title "Pedidos"

## REMOVED Requirements

### Requirement: Access to the new order screen by role

**Reason**: The old access matrix denies the finance detail and the manager list.
**Migration**: Use "Order access by role" for the updated permissions on every order address.
