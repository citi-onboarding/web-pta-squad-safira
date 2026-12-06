## Purpose

Lets salespeople and the sales manager open a draft order for a client and build its items, with the table price, the order total, and the client's available credit as the server computes them, before the order is sent to the ERP (US-005, US-006, RN-01, RN-06, RN-13).

## ADDED Requirements

### Requirement: Access to the new order screen by role

The portal SHALL open `/pedidos/novo` and `/pedidos/<id>/editar` to VENDEDOR and GERENTE. FINANCEIRO and ADMINISTRADOR MUST see the access denied message on both addresses. Opening an order screen MUST NOT give GERENTE a "Meus pedidos" menu entry or access to `/pedidos`.

#### Scenario: Salesperson or sales manager opens an order screen

- **WHEN** a salesperson or a sales manager opens `/pedidos/novo` or `/pedidos/<id>/editar`
- **THEN** the portal does not show the access denied message

#### Scenario: Finance or administrator opens an order screen

- **WHEN** a finance user or an administrator opens `/pedidos/<id>/editar`
- **THEN** the portal shows "Você não tem acesso a esta página"

#### Scenario: Sales manager still has no order list

- **WHEN** a sales manager opens `/pedidos`
- **THEN** the portal shows "Você não tem acesso a esta página"

### Requirement: Opening a draft from a client

`/pedidos/novo?cliente=<id>` SHALL ask the API to open the user's draft for the client and SHALL replace the address with `/pedidos/<id>/editar` of the order the API returns, so going back or reloading never opens another draft. The API returns a new draft, or the user's open draft or order blocked by credit for that client. While the API answers, the portal SHALL show "Abrindo o pedido…". When the API does not find the client, or the address has no client, the portal SHALL show "Cliente não encontrado.". When the client is blocked or inactive, it SHALL show "Cliente bloqueado: não pode receber pedido novo." or "Cliente inativo: não pode receber pedido novo.". Any other failure SHALL show "Não foi possível abrir o pedido. Tente de novo." with "Tentar de novo".

#### Scenario: New draft

- **WHEN** salesperson Patrícia opens `/pedidos/novo?cliente=<id of C9001>` and the API creates draft 12
- **THEN** the address becomes `/pedidos/<id of draft 12>/editar`, replacing the previous one, and the screen shows "Novo pedido · Construtora Exemplo Ltda"

#### Scenario: Reload after opening

- **WHEN** the person reloads the page after the address became `/pedidos/<id>/editar`
- **THEN** the portal reads that order and does not ask the API to open a draft again

#### Scenario: Blocked client

- **WHEN** the API refuses the draft with the code `CLIENTE_BLOQUEADO`
- **THEN** the screen shows "Cliente bloqueado: não pode receber pedido novo." and a link back to the client

#### Scenario: Inactive client

- **WHEN** the API refuses the draft with the code `CLIENTE_INATIVO`
- **THEN** the screen shows "Cliente inativo: não pode receber pedido novo."

#### Scenario: Client not found

- **WHEN** the API answers 404 for the client, or the address has no `cliente`
- **THEN** the screen shows "Cliente não encontrado."

#### Scenario: API failure

- **WHEN** the API fails while opening the draft
- **THEN** the screen shows "Não foi possível abrir o pedido. Tente de novo." and "Tentar de novo" asks again

### Requirement: Order screen header

The order screen SHALL show a back link "← <company name>" to the client's profile, the title "Novo pedido · <company name>", the order status as a status chip, and "Rascunho #<numero> salvo automaticamente às HH:MM", with the order number the API returns and the time of the order's last update in DistriLux's time (Recife). While the order loads it SHALL show "Carregando pedido…"; when the API does not find it, "Pedido não encontrado."; on any other failure, "Não foi possível carregar o pedido. Tente de novo." with "Tentar de novo".

#### Scenario: Header of a draft

- **WHEN** the screen opens draft 12 of Construtora Exemplo Ltda, last updated at 14:05 in Recife
- **THEN** it shows "← Construtora Exemplo Ltda" linking to the client's profile, "Novo pedido · Construtora Exemplo Ltda", the chip "Rascunho", and "Rascunho #12 salvo automaticamente às 14:05"

#### Scenario: Order not found

- **WHEN** the API answers 404 for the order
- **THEN** the screen shows "Pedido não encontrado."

#### Scenario: Order load failure

- **WHEN** the API fails while loading the order
- **THEN** the screen shows "Não foi possível carregar o pedido. Tente de novo." and "Tentar de novo" loads it again

### Requirement: Order that no longer accepts changes

When the order's status is neither `RASCUNHO` nor `BLOQUEADO_POR_CREDITO`, the screen SHALL show only "Este pedido não pode mais ser alterado." and the back link to the client, with no search, items to edit, or actions.

#### Scenario: Order already sent

- **WHEN** the screen opens an order in `ENVIADO_AO_ERP`
- **THEN** it shows "Este pedido não pode mais ser alterado." and the back link, and no "Enviar ao ERP"

### Requirement: Product search

Under "Adicionar produto", a field with the placeholder "Buscar produto por código ou descrição" SHALL search the active products 300 ms after the person stops typing. It SHALL show at most 8 products, each with code, description, unit, and table price (columns "Código", "Produto", "Un", "Preço"), a quantity field labelled "Quantidade de <description>" (whole number, minimum 1, starting at 1), and a button "Adicionar" labelled "Adicionar <description>" for screen readers. The search is an autocomplete and does not page: when the API finds more active products than the screen shows, it SHALL say "Mostrando <shown> de <total> produtos. Refine a busca para ver mais.". With no product found it SHALL say "Nenhum produto ativo encontrado. Produtos inativos no ERP não aparecem.". An empty field SHALL show no results.

#### Scenario: Search by code or description

- **WHEN** the person types "cabo" and stops for 300 ms
- **THEN** the portal searches "cabo" once and lists the products found, at most 8, each with "Quantidade de <description>" and "Adicionar <description>"

#### Scenario: More products than shown

- **WHEN** the API finds 10 active products for the term
- **THEN** the screen lists 8 and says "Mostrando 8 de 10 produtos. Refine a busca para ver mais."

#### Scenario: Every product shown

- **WHEN** the API finds 8 active products or fewer
- **THEN** the screen lists them all and does not ask to refine the search

#### Scenario: Nothing found

- **WHEN** the search finds no active product
- **THEN** the screen says "Nenhum produto ativo encontrado. Produtos inativos no ERP não aparecem."

### Requirement: Adding a product

"Adicionar" SHALL add the product with the quantity typed next to it. A quantity that is not a whole number greater than zero MUST NOT be added, and the screen SHALL say "Quantidade precisa ser um número inteiro maior que zero.". A product already in the order SHALL be summed into its line, and the screen SHALL say "<code> já estava no pedido: quantidade somada (<n>).", with `n` the line's resulting quantity. A new line beyond 50 MUST NOT be added, and the screen SHALL say "Um pedido tem no máximo 50 itens (RN-06)."; summing into an existing line SHALL still work with 50 lines.

#### Scenario: Add a product

- **WHEN** the person adds 2 of P9001
- **THEN** the item table has a line for P9001 with quantity 2 and the search field is cleared

#### Scenario: Invalid quantity in the search

- **WHEN** the person types 0 (or 1.5) next to a product and presses "Adicionar"
- **THEN** nothing is added and the screen says "Quantidade precisa ser um número inteiro maior que zero."

#### Scenario: Repeated product

- **WHEN** P9001 has quantity 2 and the person adds 3 of P9001
- **THEN** the line of P9001 has quantity 5 and the screen says "P9001 já estava no pedido: quantidade somada (5)."

#### Scenario: Fifty-first line

- **WHEN** the order has 50 lines and the person adds a product that is not in it
- **THEN** nothing is added and the screen says "Um pedido tem no máximo 50 itens (RN-06)."

#### Scenario: Summing at fifty lines

- **WHEN** the order has 50 lines and the person adds a product already in it
- **THEN** its line's quantity is summed and the order still has 50 lines

### Requirement: Order items

The screen SHALL list the items under "Itens do pedido (<n>/50)" with the columns "Código", "Produto", "Un", "Preço de tabela", "Qtd", and "Subtotal", and a remove button labelled "Remover" on each line. Each quantity field SHALL be labelled "Quantidade de <description>". Without items it SHALL say "Nenhum item ainda. Busque um produto acima.". A quantity that is not a whole number greater than zero SHALL mark the field invalid with "Use número inteiro maior que zero" and show "—" as the subtotal. A quantity above 9999, the API's limit per item, SHALL mark the field invalid with "A quantidade máxima por item é 9999." and show "—" as the subtotal. Prices and subtotals SHALL be the ones the API returns.

#### Scenario: No items

- **WHEN** the order has no items
- **THEN** the screen shows "Itens do pedido (0/50)" and "Nenhum item ainda. Busque um produto acima."

#### Scenario: Invalid quantity in the table

- **WHEN** the person types 0 in "Quantidade de Cabo flexível 2,5 mm² 100 m"
- **THEN** the field is invalid with "Use número inteiro maior que zero" and the line's subtotal shows "—"

#### Scenario: Quantity above the limit per item

- **WHEN** the person types 10000 in "Quantidade de Cabo flexível 2,5 mm² 100 m"
- **THEN** the field is invalid with "A quantidade máxima por item é 9999.", the line's subtotal shows "—", "Enviar ao ERP" is disabled with "Corrija as quantidades marcadas para enviar.", and the portal does not send the items

#### Scenario: Remove a line

- **WHEN** the person presses "Remover" on a line
- **THEN** the line leaves the table and the count drops by one

### Requirement: Automatic saving with the server's numbers

Every change of the items SHALL be saved to the API after a short pause, without a save button, as long as every quantity is a whole number from 1 to 9999. The portal SHALL send one save at a time: a change made while a save waits for its answer SHALL be sent after that answer, and only the latest such change. The client box values, the order total, the line subtotals, the order status, and the save time SHALL come from the API's latest answer; the portal MUST NOT compute them. An order blocked by credit SHALL open for editing like a draft, and after a change SHALL show the status the API returns.

#### Scenario: Change saved

- **WHEN** the person adds 2 of P9001 and the API answers with total R$ 579,80
- **THEN** the portal sends the whole item list once and the box shows "Total do pedido" R$ 579,80 as answered

#### Scenario: One save per change

- **WHEN** the person changes one quantity once and the API answers
- **THEN** the portal sends exactly one `PUT` for that change, and sends no other while the person changes nothing

#### Scenario: One save at a time

- **WHEN** a save waits for the API's answer and the person changes the quantity to 4 and then to 5
- **THEN** the portal sends nothing else until the answer arrives, and then sends only the list with 5

#### Scenario: Invalid quantity is not saved

- **WHEN** a line has quantity 0
- **THEN** the portal does not send the items until the quantity is valid again

#### Scenario: Order blocked by credit becomes a draft

- **WHEN** the screen opens an order in `BLOQUEADO_POR_CREDITO`, the person changes a quantity, and the API answers with status `RASCUNHO`
- **THEN** the chip changes from "Bloqueado por crédito" to "Rascunho"

### Requirement: Errors when saving

When saving fails, the screen SHALL keep the items as typed and show an error message: "<code> está inativo no ERP. Remova o item para salvar." for `PRODUTO_INATIVO`; "<code> não existe mais no catálogo. Remova o item para salvar." for `PRODUTO_NAO_ENCONTRADO`; "O total passou do valor máximo de um pedido. Reduza as quantidades." for `VALOR_ACIMA_DO_PERMITIDO`; "Este pedido não pode mais ser alterado." for `STATUS_NAO_EDITAVEL`; and "Não foi possível salvar o rascunho. Tente de novo." with "Tentar de novo" for any other failure.

#### Scenario: Inactive product

- **WHEN** the API refuses the items with `PRODUTO_INATIVO` for the product of P9002
- **THEN** the screen says "P9002 está inativo no ERP. Remova o item para salvar."

#### Scenario: Product not found

- **WHEN** the API refuses the items with `PRODUTO_NAO_ENCONTRADO` for the product of P9002
- **THEN** the screen says "P9002 não existe mais no catálogo. Remova o item para salvar."

#### Scenario: Amount too large

- **WHEN** the API refuses the items with `VALOR_ACIMA_DO_PERMITIDO`
- **THEN** the screen says "O total passou do valor máximo de um pedido. Reduza as quantidades."

#### Scenario: Order no longer editable

- **WHEN** the API refuses the items with `STATUS_NAO_EDITAVEL`
- **THEN** the screen says "Este pedido não pode mais ser alterado."

#### Scenario: Network failure

- **WHEN** saving fails for any other reason
- **THEN** the screen says "Não foi possível salvar o rascunho. Tente de novo." and "Tentar de novo" sends the items again

### Requirement: Client and credit box

A box SHALL show "Cliente" with the company name and code, "Limite disponível", "Total do pedido", "Disponível após o pedido", a bar of the total against the available limit, and "Total e limite recalculados a cada mudança". A negative "Disponível após o pedido" SHALL show in red and bold, with the minus sign. When the total is above the available limit, the box SHALL say "Acima do limite disponível: o envio será barrado.".

#### Scenario: Values from the API

- **WHEN** the API answers with available limit R$ 12.000,00, total R$ 579,80, and available after the order R$ 11.420,20
- **THEN** the box shows those three values

#### Scenario: Above the available limit

- **WHEN** the API answers with available after the order -R$ 500,00
- **THEN** "Disponível após o pedido" shows "-R$ 500,00" in red and bold, the box says "Acima do limite disponível: o envio será barrado.", and "Enviar ao ERP" stays enabled

### Requirement: Order actions

The screen SHALL offer "Enviar ao ERP" and "Salvar rascunho e sair". "Enviar ao ERP" SHALL be disabled only when the order has no items, with "Adicione pelo menos um item para enviar." next to it; when a quantity is invalid, with "Corrija as quantidades marcadas para enviar." next to it; when the last save failed, with "O rascunho não foi salvo. Resolva o erro para enviar." next to it; or while a change is not saved yet, with "Aguarde o rascunho ser salvo para enviar." next to it. Pressing it SHALL hand the saved order over to the submission flow. "Salvar rascunho e sair" SHALL save pending changes, wait for the answer, and then go to `/pedidos` for a salesperson and to the client's profile for the sales manager; when the save fails, the person SHALL stay on the screen with the save error. With an invalid quantity, "Salvar rascunho e sair" MUST NOT leave: the screen SHALL say "Corrija as quantidades marcadas antes de sair." under the button and move the focus to the first marked quantity.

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

#### Scenario: Send hands over

- **WHEN** the order has valid items and the person presses "Enviar ao ERP"
- **THEN** the order is handed over to the submission flow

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

### Requirement: Phone layout

At 390 px wide the screen SHALL fit without horizontal scrolling, and a bar at the bottom SHALL show "Total <value>", "Disponível <value>" (the available limit), and the button "Enviar", disabled under the same rules as "Enviar ao ERP".

#### Scenario: Bottom bar

- **WHEN** the order has a total of R$ 579,80 and an available limit of R$ 12.000,00
- **THEN** the bottom bar shows "Total R$ 579,80", "Disponível R$ 12.000,00", and "Enviar"

#### Scenario: Bottom bar disabled

- **WHEN** the order has no items
- **THEN** "Enviar" in the bottom bar is disabled
