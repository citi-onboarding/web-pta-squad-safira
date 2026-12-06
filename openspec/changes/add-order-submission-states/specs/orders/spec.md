## ADDED Requirements

### Requirement: Sending an order to the ERP

Pressing "Enviar ao ERP", or "Enviar" in the phone bar, SHALL send the saved order to the API once, with the order total shown on the screen as `totalConfirmadoCentavos`, which the API requires in every submission, and wait up to 2 minutes and 30 seconds for the answer, because the server may take up to 2 minutes with the ERP's retries. While the request runs, the screen SHALL show "Enviando ao ERP…" on a disabled, loading "Enviar ao ERP" and the text "Não feche nem recarregue: o envio continua e não cria pedido em dobro.", and SHALL lock the product search, the quantities, the remove buttons, "Salvar rascunho e sair", and "Enviar" in the phone bar, so the person can neither change the order nor send it again. When the API accepts the order, the portal SHALL go to `/pedidos/<id>` and show "Pedido enviado ao ERP: nº <numeroErp>". A success answer that is not an order in `ENVIADO_AO_ERP` with an ERP number SHALL be handled as a failure without a submission code. The API answers a repeated send of an order already in `ENVIADO_AO_ERP` the same way, with the order and its ERP number and without sending it to the ERP again, so the portal SHALL show it the same way. When no answer arrives in time or the request fails without a submission code, the portal MUST NOT show the order as sent or as failed by itself: it SHALL read the order again and show the state of the status the API returns; when that order can still be edited, it SHALL say "Não foi possível enviar o pedido. Tente de novo.". When reading the order again also fails, the portal MUST NOT go back to the ready-to-send state with no message: it SHALL say "Não foi possível confirmar o envio agora. “Tentar de novo” confere no ERP antes de enviar e não duplica." with "Tentar de novo". A second press, a double click included, MUST NOT send a second request while one runs. When the person leaves the order screen while the request runs, its answer MUST NOT take them to the order page from wherever they went. At 390 px the bottom bar's button SHALL show "Enviando…" while the order is being sent.

#### Scenario: Send in progress

- **WHEN** the person presses "Enviar ao ERP" and the API has not answered yet
- **THEN** the button shows "Enviando ao ERP…" and is disabled, the screen says "Não feche nem recarregue: o envio continua e não cria pedido em dobro.", the quantities, the search, and "Salvar rascunho e sair" are disabled, the phone bar's button shows "Enviando…" and is disabled, and pressing again sends nothing

#### Scenario: Order sent

- **WHEN** the API answers the submission with the order in `ENVIADO_AO_ERP` and ERP number P-1001
- **THEN** the portal goes to `/pedidos/<id>` and shows "Pedido enviado ao ERP: nº P-1001"

#### Scenario: Order already sent

- **WHEN** the person sends an order the API already sent, and the API answers with the order in `ENVIADO_AO_ERP` and ERP number P-1001
- **THEN** the portal goes to `/pedidos/<id>` and shows "Pedido enviado ao ERP: nº P-1001", and no error message

#### Scenario: No answer in time

- **WHEN** the submission request gets no answer within its time limit and reading the order again returns it in `ENVIADO_AO_ERP`
- **THEN** the portal shows no error and goes to `/pedidos/<id>` as for a sent order

#### Scenario: Success answer without an ERP number

- **WHEN** the API answers the submission with success, but the order has no ERP number
- **THEN** the portal does not show the order as sent and reads the order again, as for a failure without a submission code

#### Scenario: Double click on send

- **WHEN** the person double-clicks "Enviar ao ERP"
- **THEN** the portal sends one request

#### Scenario: Person leaves while the send runs

- **WHEN** the person presses "Enviar ao ERP", goes to the client's profile before the answer, and the API then answers with the order in `ENVIADO_AO_ERP`
- **THEN** the portal stays on the client's profile

#### Scenario: Send and reading again both fail

- **WHEN** the submission fails without a submission code and reading the order again fails too
- **THEN** the screen says "Não foi possível confirmar o envio agora. “Tentar de novo” confere no ERP antes de enviar e não duplica." and "Tentar de novo" sends the order again

#### Scenario: Failure without a code on an order still editable

- **WHEN** the submission fails without a submission code and reading the order again returns it in `RASCUNHO`
- **THEN** the screen says "Não foi possível enviar o pedido. Tente de novo." and the items can be edited

### Requirement: Submission outcomes

The portal SHALL choose the message of a refused submission by the `codigo` of the answer, never by its text, and SHALL read the order again after each refused submission so the status shown is the server's. The message SHALL stay until the person sends again or the order changes, by a save, by the reading every 3 seconds, or by another device: a message about an order that is no longer as it was MUST NOT stay. The one exception is `PRODUTO_INDISPONIVEL`, whose message SHALL stay while the person removes the products it lists, and SHALL go away once none of them is among the order's items or the person sends again. When the order read again after a refusal is already in `ENVIADO_AO_ERP`, the portal SHALL treat it as a sent order. The portal SHALL show:

- `CREDITO_INSUFICIENTE`: "Pedido barrado: crédito insuficiente." with "Limite disponível", "Total do pedido", and "Passou", the values of the answer (US-006). Only `credito.limiteDisponivelCentavos` is required in the answer, and an excess of 0 is accepted, so a slightly different answer still shows why the order was blocked. No "Encaminhar ao financeiro" action (FRONT-16).
- `CLIENTE_NAO_ATIVO`: "Cliente bloqueado: não pode receber pedido novo." for `BLOQUEADO`, "Cliente inativo: não pode receber pedido novo." for `INATIVO`, and "Cliente não encontrado no ERP: não pode receber pedido novo." for `NAO_ENCONTRADO`.
- `ERP_RECUSOU`: "O ERP recusou o pedido. Motivo: <motivo>. Ajuste o item e envie de novo.", with the order's items editable again, unless the order on screen is still in `ERRO_DE_ENVIO` (see "Refusal after an inconclusive reconciliation").
- `ERRO_DE_ENVIO`: the send error message of the requirement "Send error and retry".
- `CREDITO_NAO_CONFERIDO`: "Não foi possível conferir o crédito agora. Tente de novo em instantes." The API also answers it when its time runs out before the order is created in the ERP; nothing was created, so the same text applies.
- `PRECOS_NAO_CONFERIDOS`: "Não foi possível conferir os preços no ERP agora. Tente de novo em instantes."
- `PRODUTO_INDISPONIVEL`: "Produto indisponível no ERP. Remova o item para enviar o pedido." when one listed product is still among the order's items, or "Produtos indisponíveis no ERP. Remova os itens para enviar o pedido." when more are, followed by each listed product that is still among the order's items, matched by its ERP code, as "<descricao> (<produto>)" with a "Remover" button whose accessible name is "Remover <descricao>". "Remover" SHALL take the item out of the order by the same save as the remove button of the items table, and SHALL be disabled while the items are locked. Sending again does not help until the products are removed (BACK-08), unless the order on screen is still in `ERRO_DE_ENVIO` (see "Refusal after an inconclusive reconciliation").
- `PEDIDO_SEM_ITENS`: "O pedido está sem itens. Adicione pelo menos um item para enviar." (the code's name is provisional in BACK-08; the behavior is not).
- `ENVIO_NAO_PERMITIDO`: the state of the order's current status, which on the order screen is "Este pedido não pode mais ser alterado." with "Ver pedido". When the order cannot be read again, or on the order page, the screen SHALL say "Este pedido não pode ser enviado por aqui: está “<status>”.", with the label of the `statusPedido` of the answer as the status chip shows it ("Aguardando financeiro", "Aprovado", or "Recusado").
- `JA_EM_ENVIO`: no message of its own; the state of the order's current status. The API answers it only for an order in `ENVIANDO`; when the order cannot be read again, the `statusPedido` of the answer stands for it, so the screen shows the sending state and reads the order again.
- `PRECOS_MUDARAM`: the confirmation of the requirement "Price change confirmation".

#### Scenario: Insufficient credit

- **WHEN** the API refuses the submission with `CREDITO_INSUFICIENTE`, available limit 1000000, total 1250000, and excess 250000 cents
- **THEN** the screen shows "Pedido barrado: crédito insuficiente." with "Limite disponível R$ 10.000,00", "Total do pedido R$ 12.500,00", and "Passou R$ 2.500,00", and no "Encaminhar ao financeiro"

#### Scenario: Blocked client

- **WHEN** the API refuses the submission with `CLIENTE_NAO_ATIVO` and `statusCliente` `BLOQUEADO`
- **THEN** the screen shows "Cliente bloqueado: não pode receber pedido novo."

#### Scenario: Inactive client

- **WHEN** the API refuses the submission with `CLIENTE_NAO_ATIVO` and `statusCliente` `INATIVO`
- **THEN** the screen shows "Cliente inativo: não pode receber pedido novo."

#### Scenario: Client missing from the ERP

- **WHEN** the API refuses the submission with `CLIENTE_NAO_ATIVO` and `statusCliente` `NAO_ENCONTRADO`
- **THEN** the screen shows "Cliente não encontrado no ERP: não pode receber pedido novo."

#### Scenario: ERP refusal

- **WHEN** the API refuses the submission with `ERP_RECUSOU` and motivo "quantidade acima do máximo por pedido", and reading the order again returns it in `RASCUNHO`
- **THEN** the screen shows "O ERP recusou o pedido. Motivo: quantidade acima do máximo por pedido. Ajuste o item e envie de novo." and the quantities can be edited

#### Scenario: Credit not checked

- **WHEN** the API refuses the submission with `CREDITO_NAO_CONFERIDO`
- **THEN** the screen shows "Não foi possível conferir o crédito agora. Tente de novo em instantes."

#### Scenario: Order already being sent

- **WHEN** the API refuses the submission with `JA_EM_ENVIO` and reading the order again returns it in `ENVIANDO`
- **THEN** the screen shows the sending state of the requirement "Order being sent"

#### Scenario: Order already being sent and not read again

- **WHEN** the API refuses the submission with `JA_EM_ENVIO` and `statusPedido` `ENVIANDO`, and reading the order again fails
- **THEN** the screen shows the sending state and reads the order again every 3 seconds

#### Scenario: Order sent elsewhere before the refusal

- **WHEN** the API refuses the submission with `JA_EM_ENVIO` and reading the order again returns it in `ENVIADO_AO_ERP` with ERP number P-1001
- **THEN** the portal goes to `/pedidos/<id>` and shows "Pedido enviado ao ERP: nº P-1001"

#### Scenario: Refusal dropped once the order changes

- **WHEN** the API refuses the submission with `ERP_RECUSOU` and the person changes a quantity that is then saved
- **THEN** the screen no longer shows the ERP's refusal

#### Scenario: Credit refusal with fewer fields

- **WHEN** the API refuses the submission with `CREDITO_INSUFICIENTE`, a `credito` with only `limiteDisponivelCentavos`, and an excess of 0
- **THEN** the portal reads it as a credit refusal and not as a failure without a code

#### Scenario: Prices not checked

- **WHEN** the API refuses the submission with `PRECOS_NAO_CONFERIDOS` and reading the order again returns it in `RASCUNHO`
- **THEN** the screen shows "Não foi possível conferir os preços no ERP agora. Tente de novo em instantes." and "Enviar ao ERP" can be pressed again

#### Scenario: Product unavailable

- **WHEN** the API refuses the submission with `PRODUTO_INDISPONIVEL` listing product P9001 "Cabo flexível", which is among the order's items, and reading the order again returns it in `RASCUNHO`
- **THEN** the screen shows "Produto indisponível no ERP. Remova o item para enviar o pedido." and "Cabo flexível (P9001)" with a "Remover" button named "Remover Cabo flexível"

#### Scenario: Removing an unavailable product from the message

- **WHEN** the API refused the submission with `PRODUTO_INDISPONIVEL` listing P9001 "Cabo flexível" and P9002 "Eletroduto corrugado", and the person presses "Remover Cabo flexível"
- **THEN** the portal saves the order without that item, and the message stays, now with "Produto indisponível no ERP. Remova o item para enviar o pedido." and only "Eletroduto corrugado (P9002)"

#### Scenario: Last unavailable product removed

- **WHEN** the message lists only P9002 "Eletroduto corrugado" and the person removes it, from the message or from the items table, and the save succeeds
- **THEN** the message goes away and the order can be sent again

#### Scenario: Unavailable product after a send error

- **WHEN** the order is in `ERRO_DE_ENVIO`, the person presses "Tentar de novo", the API refuses it with `PRODUTO_INDISPONIVEL`, and reading the order again returns it in `RASCUNHO`
- **THEN** the items are no longer locked and the "Remover" buttons of the message can be pressed

#### Scenario: Order without items on the server

- **WHEN** the API refuses the submission with `PEDIDO_SEM_ITENS`
- **THEN** the screen shows "O pedido está sem itens. Adicione pelo menos um item para enviar."

#### Scenario: Submission not allowed

- **WHEN** the API refuses the submission with `ENVIO_NAO_PERMITIDO` and `statusPedido` `AGUARDANDO_FINANCEIRO`, and reading the order again returns it in `AGUARDANDO_FINANCEIRO`
- **THEN** the order screen shows "Este pedido não pode mais ser alterado." and "Ver pedido", which leads to `/pedidos/<id>`

#### Scenario: Submission not allowed and not read again

- **WHEN** the API refuses the submission with `ENVIO_NAO_PERMITIDO` and `statusPedido` `AGUARDANDO_FINANCEIRO`, and reading the order again fails
- **THEN** the screen shows "Este pedido não pode ser enviado por aqui: está “Aguardando financeiro”."

#### Scenario: Message chosen by code

- **WHEN** the API refuses the submission with `CREDITO_NAO_CONFERIDO` and a `detail` in English
- **THEN** the screen shows the Portuguese message of the code and not the `detail`

### Requirement: Price change confirmation

When the API refuses the submission with `PRECOS_MUDARAM`, the portal SHALL open a dialog titled "Preços mudaram no ERP" with "Desde que o pedido foi montado, o preço de tabela de <n> item mudou. Confira antes de enviar." (or "<n> itens" for more than one), a table with the columns "Produto", "Antes", and "Agora", "Total anterior", "Novo total", and the buttons "Voltar ao pedido" and "Confirmar novos preços e enviar". When the refusal lists no item, because no price changed but the confirmed total is out of date (BACK-08), the dialog SHALL say "O total do pedido mudou desde a sua confirmação. Confira o novo total antes de enviar." instead, with no table. New prices MUST only be sent after "Confirmar novos preços e enviar", which SHALL send the order again with the new total as the confirmed total. While that send runs, the dialog MUST NOT close. "Voltar ao pedido" SHALL close the dialog, send nothing, and read the order again.

#### Scenario: Prices changed

- **WHEN** the API refuses the submission with `PRECOS_MUDARAM` for "Cabo flexível" from 10000 to 12500 cents, total 10000 before and 12500 now
- **THEN** the dialog "Preços mudaram no ERP" says "o preço de tabela de 1 item mudou", lists "Cabo flexível" with "R$ 100,00" and "R$ 125,00", and shows "Total anterior R$ 100,00" and "Novo total R$ 125,00"

#### Scenario: Confirmed total out of date

- **WHEN** the API refuses the submission with `PRECOS_MUDARAM`, no item, total 10000 before and 12500 now
- **THEN** the dialog says "O total do pedido mudou desde a sua confirmação. Confira o novo total antes de enviar.", shows no price table, and shows "Novo total R$ 125,00"

#### Scenario: Confirming the new prices

- **WHEN** the person presses "Confirmar novos preços e enviar"
- **THEN** the portal sends the order again with the confirmed total 12500, and the dialog cannot be closed until the answer arrives

#### Scenario: Nothing sent without confirmation

- **WHEN** the dialog opens and the person presses "Voltar ao pedido"
- **THEN** the dialog closes and the portal sends no other submission

### Requirement: Order being sent

An order in `ENVIANDO`, opened on the order screen or on the order page, SHALL show the sending state with its items locked and SHALL be read again every 3 seconds until its status changes. When the order has been in `ENVIANDO` for more than 3 minutes, counted from the time of its latest status change to `ENVIANDO` in the order's history and not from when the page opened, the screen SHALL say "O envio está demorando." with "Tentar de novo", which sends the order again through the same submission. When the status changes, the screen SHALL follow it: `ENVIADO_AO_ERP` goes to the order page with "Pedido enviado ao ERP: nº <numeroErp>", and `ERRO_DE_ENVIO` shows the send error message. The screen SHALL go to the order page once, even when a "Tentar de novo" answer and the status change arrive together. The time in `ENVIANDO` SHALL count from the most recent change to `ENVIANDO` in the history, whatever order the history is listed in. The time SHALL be measured by the server's clock, taken from the `Date` header of the API's answers, so a browser clock ahead or behind MUST NOT offer "Tentar de novo" early or late.

#### Scenario: Reload during a send

- **WHEN** the person opens `/pedidos/<id>/editar` and the API returns the order in `ENVIANDO`, entered 1 minute ago
- **THEN** the screen shows "Enviando ao ERP…" and "Não feche nem recarregue: o envio continua e não cria pedido em dobro.", the items are locked, and the portal reads the order again every 3 seconds

#### Scenario: The send finishes while waiting

- **WHEN** the order is being read again every 3 seconds and the API returns it in `ENVIADO_AO_ERP` with ERP number P-1001
- **THEN** the portal stops reading it again, goes to `/pedidos/<id>`, and shows "Pedido enviado ao ERP: nº P-1001"

#### Scenario: Retry of a long send succeeds

- **WHEN** the order has been in `ENVIANDO` for 4 minutes, the person presses "Tentar de novo", and the API answers with the order in `ENVIADO_AO_ERP`
- **THEN** the portal goes to `/pedidos/<id>` once

#### Scenario: Browser clock ahead of the server

- **WHEN** the browser's clock is 5 minutes ahead of the server's and the order entered `ENVIANDO` 1 minute ago by the server's clock
- **THEN** the screen does not say "O envio está demorando."

#### Scenario: Send taking too long

- **WHEN** the order's history shows it entered `ENVIANDO` 4 minutes ago and it is still in `ENVIANDO`
- **THEN** the screen says "O envio está demorando." and "Tentar de novo" sends the order again

### Requirement: Send error and retry

An order in `ERRO_DE_ENVIO`, or a submission refused with `ERRO_DE_ENVIO`, SHALL show "Erro de envio. O ERP não confirmou o pedido. Use “Tentar de novo” em instantes.", the button "Tentar de novo", and "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica." The portal MUST NOT say that the order was not created in the ERP. "Tentar de novo" SHALL send the order again through the same submission, with the order's current total as `totalConfirmadoCentavos`, and show its outcome.

#### Scenario: Send error

- **WHEN** the API refuses the submission with `ERRO_DE_ENVIO`
- **THEN** the screen shows "Erro de envio. O ERP não confirmou o pedido. Use “Tentar de novo” em instantes.", "Tentar de novo", and "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica.", and never "O pedido não foi criado no ERP"

#### Scenario: Retry succeeds

- **WHEN** the person presses "Tentar de novo" and the API answers with the order in `ENVIADO_AO_ERP` and ERP number P-1001
- **THEN** the portal shows the order page with "Pedido enviado ao ERP: nº P-1001"

#### Scenario: Refusal after an inconclusive reconciliation

- **WHEN** a retry is refused with a code that has its own message other than `ERRO_DE_ENVIO` and `ENVIO_NAO_PERMITIDO` (for example `ERP_RECUSOU`, `PRODUTO_INDISPONIVEL`, or `CREDITO_NAO_CONFERIDO`) and the order on screen is still in `ERRO_DE_ENVIO` with its items locked (BACK-08: the previous send could not be confirmed in the ERP)
- **THEN** the screen shows the refusal without asking for an edit ("O ERP recusou o pedido. Motivo: <motivo>." or "Produto indisponível no ERP." with the products and no "Remover"), followed by the send error message with "Tentar de novo" enabled

### Requirement: Order page

`/pedidos/<id>` SHALL show "Pedido #<numero>" with the order status as a status chip, the client's company name linking to the client's profile, and "Nº no ERP <numeroErp>" only when the order has one. It SHALL show the success notice after a send, only once: reloading the page or coming back to it through the browser history MUST NOT show it again, and going to another order's page MUST NOT show it there; the send error message with "Tentar de novo" for an order in `ERRO_DE_ENVIO`, the sending state for an order in `ENVIANDO`, and a link "Continuar montando" to `/pedidos/<id>/editar` for an order in `RASCUNHO` or `BLOQUEADO_POR_CREDITO`. While the order loads it SHALL show "Carregando pedido…"; when the API does not find it, "Pedido não encontrado."; on any other failure, "Não foi possível carregar o pedido. Tente de novo." with "Tentar de novo".

#### Scenario: Sent order

- **WHEN** the person opens `/pedidos/<id>` of order 12 in `ENVIADO_AO_ERP` with ERP number P-1001
- **THEN** the page shows "Pedido #12", the chip "Enviado ao ERP", and "Nº no ERP P-1001"

#### Scenario: Notice shown once

- **WHEN** the person lands on `/pedidos/<id>` after a send and reloads the page
- **THEN** the page no longer shows "Pedido enviado ao ERP: nº <numeroErp>"

#### Scenario: Notice not carried to another order

- **WHEN** the person lands on `/pedidos/<id>` after a send and then opens the page of another order
- **THEN** the other order's page does not show "Pedido enviado ao ERP: nº <numeroErp>"

#### Scenario: Order without ERP number

- **WHEN** the order has no ERP number
- **THEN** the page does not show "Nº no ERP"

#### Scenario: Order with a send error

- **WHEN** the person opens `/pedidos/<id>` of an order in `ERRO_DE_ENVIO`
- **THEN** the page shows the send error message and "Tentar de novo"

#### Scenario: Draft order

- **WHEN** the person opens `/pedidos/<id>` of an order in `RASCUNHO`
- **THEN** the page shows "Continuar montando" linking to `/pedidos/<id>/editar`

#### Scenario: Order not found

- **WHEN** the API answers 404 for the order
- **THEN** the page shows "Pedido não encontrado."

## MODIFIED Requirements

### Requirement: Access to the new order screen by role

The portal SHALL open `/pedidos/novo`, `/pedidos/<id>/editar`, and `/pedidos/<id>` to VENDEDOR and GERENTE. FINANCEIRO and ADMINISTRADOR MUST see the access denied message on these addresses. Opening an order screen or an order page MUST NOT give GERENTE a "Meus pedidos" menu entry or access to `/pedidos`.

#### Scenario: Salesperson or sales manager opens an order screen

- **WHEN** a salesperson or a sales manager opens `/pedidos/novo` or `/pedidos/<id>/editar`
- **THEN** the portal does not show the access denied message

#### Scenario: Salesperson or sales manager opens an order page

- **WHEN** a salesperson or a sales manager opens `/pedidos/<id>`
- **THEN** the portal does not show the access denied message

#### Scenario: Finance or administrator opens an order screen

- **WHEN** a finance user or an administrator opens `/pedidos/<id>/editar` or `/pedidos/<id>`
- **THEN** the portal shows "Você não tem acesso a esta página"

#### Scenario: Sales manager still has no order list

- **WHEN** a sales manager opens `/pedidos`
- **THEN** the portal shows "Você não tem acesso a esta página"

### Requirement: Order that no longer accepts changes

The order screen SHALL allow changes only for an order in `RASCUNHO` or `BLOQUEADO_POR_CREDITO`. For an order in `ENVIANDO` or `ERRO_DE_ENVIO`, it SHALL show the header and the items with every field and action locked, SHALL NOT save automatically, and SHALL show the sending state or the send error message, because a retry must send the same items (BACK-08). For any other status, it SHALL show only "Este pedido não pode mais ser alterado.", the back link to the client, and a link "Ver pedido" to `/pedidos/<id>`, with no search, items to edit, or actions.

#### Scenario: Order already sent

- **WHEN** the screen opens an order in `ENVIADO_AO_ERP`
- **THEN** it shows "Este pedido não pode mais ser alterado.", the back link, and "Ver pedido", and no "Enviar ao ERP"

#### Scenario: Order with a send error

- **WHEN** the screen opens an order in `ERRO_DE_ENVIO`
- **THEN** it shows the items with the quantities, the search, and "Remover" disabled, the send error message with "Tentar de novo", "Enviar ao ERP" disabled with "Use “Tentar de novo” para reenviar o pedido.", and sends no item changes

### Requirement: Client and credit box

A box SHALL show "Cliente" with the company name and code, "− Pedidos enviados não faturados" with the API's value of the orders sent and not billed yet, "Limite disponível", "Total do pedido", "Disponível após o pedido", a bar of the total against the available limit, and "Total e limite recalculados a cada mudança". The available limit is the API's, with the unbilled orders already deducted (BACK-07). A negative "Disponível após o pedido" SHALL show in red and bold, with the minus sign. When the total is above the available limit, the box SHALL say "Acima do limite disponível: o envio será barrado.".

#### Scenario: Values from the API

- **WHEN** the API answers with unbilled orders R$ 1.500,00, available limit R$ 12.000,00, total R$ 579,80, and available after the order R$ 11.420,20
- **THEN** the box shows "− Pedidos enviados não faturados" R$ 1.500,00 and those three values

#### Scenario: Above the available limit

- **WHEN** the API answers with available after the order -R$ 500,00
- **THEN** "Disponível após o pedido" shows "-R$ 500,00" in red and bold, the box says "Acima do limite disponível: o envio será barrado.", and "Enviar ao ERP" stays enabled

### Requirement: Order actions

The screen SHALL offer "Enviar ao ERP" and "Salvar rascunho e sair". "Enviar ao ERP" SHALL be disabled only when the order has no items, with "Adicione pelo menos um item para enviar." next to it; when a quantity is invalid, with "Corrija as quantidades marcadas para enviar." next to it; when the last save failed, with "O rascunho não foi salvo. Resolva o erro para enviar." next to it; while a change is not saved yet, with "Aguarde o rascunho ser salvo para enviar." next to it; while a submission runs, as "Enviando ao ERP…"; or when the order is in `ERRO_DE_ENVIO`, with "Use “Tentar de novo” para reenviar o pedido." next to it. Pressing it SHALL send the saved order to the ERP as the requirement "Sending an order to the ERP" says. "Salvar rascunho e sair" SHALL save pending changes, wait for the answer, and then go to `/pedidos` for a salesperson and to the client's profile for the sales manager; when the save fails, the person SHALL stay on the screen with the save error. With an invalid quantity, "Salvar rascunho e sair" MUST NOT leave: the screen SHALL say "Corrija as quantidades marcadas antes de sair." under the button and move the focus to the first marked quantity.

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
- **THEN** pending changes are saved and the portal goes to the client's profile
