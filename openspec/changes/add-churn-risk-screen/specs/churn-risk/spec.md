## ADDED Requirements

### Requirement: Access to the clients at risk

The page "Clientes em risco" SHALL be open to GERENTE, FINANCEIRO and VENDEDOR. An ADMINISTRADOR who opens it SHALL see "Você não tem acesso a esta página".

#### Scenario: Manager opens the page from the menu

- **WHEN** a signed-in GERENTE chooses "Clientes em risco" in the menu
- **THEN** the portal shows the page with the level 1 heading "Clientes em risco"

#### Scenario: Administrator opens the address

- **WHEN** a signed-in ADMINISTRADOR opens `/clientes-em-risco`
- **THEN** the portal shows "Você não tem acesso a esta página" and asks the API for nothing about risks

### Requirement: Clients at risk of the latest calculation

The page SHALL show the clients the API returns, in the order it returns them, with the time of the calculation as "Calculado em DD/MM/AAAA HH:mm" in Recife time, and the number of clients ("1 cliente", "N clientes"). The text under the heading SHALL be "Clientes com risco alto e médio de deixar de comprar, de todas as carteiras." for GERENTE and FINANCEIRO, and "Clientes da sua carteira com risco alto e médio de deixar de comprar." for VENDEDOR.

#### Scenario: Manager sees the list

- **WHEN** the API returns a calculation of 07/12/2026 06:00 in Recife with two clients
- **THEN** the page shows "Calculado em 07/12/2026 06:00", "2 clientes" and the two clients in the API order

#### Scenario: Salesperson sees the text of their portfolio

- **WHEN** a VENDEDOR opens the page
- **THEN** the page shows "Clientes da sua carteira com risco alto e médio de deixar de comprar."

### Requirement: Content of each client at risk

Each client SHALL show: the company name as a link to its profile, and its ERP code; the salesperson's name, or the salesperson code when the name is null, only for GERENTE and FINANCEIRO; the band as "Risco alto" or "Risco médio" in words with an icon; the main reason; the last purchase as DD/MM/AAAA, or "Sem compras" when null; the revenue of the last 12 months as `R$ 1.234,56`, negative values with a minus sign; and the contact state. A profile opened from this page SHALL keep "Clientes em risco" marked in the menu and SHALL show "← Clientes em risco", which returns to the page with its filters. The page SHALL send its address in a navigation state key of its own, and the menu and the back link SHALL read it through one helper that compares the address ignoring letter case, as the router does. The columns SHALL be "Cliente", "Vendedor" (all-portfolio roles only), "Faixa", "Motivo principal", "Última compra", "Faturamento 12 meses" and "Contato".

#### Scenario: A high-risk client

- **WHEN** a GERENTE sees "Construtora Exemplo Ltda", C9001, of Patrícia, high risk, "Está há 75 dias sem comprar.", last purchase 2026-09-23 and 4.830.000 cents
- **THEN** the row shows a link "Construtora Exemplo Ltda" to its profile, "C9001", "Patrícia", "Risco alto", "Está há 75 dias sem comprar.", "23/09/2026" and "R$ 48.300,00"

#### Scenario: Profile opened from the page

- **WHEN** the GERENTE opens "Construtora Exemplo Ltda" from `/clientes-em-risco?segmento=Construtora`
- **THEN** the menu marks "Clientes em risco", not "Clientes"
- **AND** "← Clientes em risco" returns to `/clientes-em-risco?segmento=Construtora`

#### Scenario: Profile opened from an address in another letter case

- **WHEN** the GERENTE opens "Construtora Exemplo Ltda" from `/Clientes-em-risco?segmento=Construtora`
- **THEN** the menu marks "Clientes em risco" and "← Clientes em risco" returns to `/Clientes-em-risco?segmento=Construtora`

#### Scenario: Columns of the list

- **WHEN** a GERENTE opens the page
- **THEN** the columns are "Cliente", "Vendedor", "Faixa", "Motivo principal", "Última compra", "Faturamento 12 meses" and "Contato", and each phone card names the band "Faixa"

#### Scenario: Salesperson without the salesperson column

- **WHEN** a VENDEDOR opens the page
- **THEN** the list has no "Vendedor" column

#### Scenario: Client without receivables and with negative revenue

- **WHEN** an item has no last purchase and -50.000 cents of revenue
- **THEN** the row shows "Sem compras" and "-R$ 500,00"

#### Scenario: Salesperson without a portal user

- **WHEN** an item has `vendedorNome` null and `codigoVendedor` "Marcos Viana"
- **THEN** the salesperson shows "Marcos Viana"

### Requirement: Contact deadline and contact state

The contact state SHALL show, for a contact recorded on or after the item's calculation time, only "Contato em DD/MM/AAAA por <nome>: <resultado>. Próxima ação: <próxima ação>." (DistriLux answer to question 20, 08/12/2026); a contact recorded before the answer has no result and SHALL show only "Contato em DD/MM/AAAA por <nome>". The results SHALL read "Vai voltar a comprar" (`VAI_VOLTAR_A_COMPRAR`), "Sem interesse" (`SEM_INTERESSE`), "Problema com a DistriLux" (`PROBLEMA_COM_A_DISTRILUX`), "Não atendeu" (`SEM_RESPOSTA`) and "Cliente perdido" (`CLIENTE_PERDIDO`). Otherwise it SHALL show: for a high-risk client, the chip "Contato atrasado" with an icon when the API marks the contact as late, or else "Contato até DD/MM/AAAA" from the deadline (2 business days, computed by the API); for a medium-risk client, "Sem prazo"; and, when an older contact exists, "Último contato em DD/MM/AAAA por <nome>".

#### Scenario: High risk within the deadline

- **WHEN** a high-risk item has no contact, the deadline 2026-12-09 and is not late
- **THEN** the contact state shows "Contato até 09/12/2026" and no "Contato atrasado"

#### Scenario: High risk past the deadline

- **WHEN** a high-risk item has no contact, the deadline 2026-12-04 and is late
- **THEN** the contact state shows "Contato atrasado" and no "Contato até"

#### Scenario: Medium risk

- **WHEN** a medium-risk item has no contact
- **THEN** the contact state shows "Sem prazo"

#### Scenario: Contact recorded on the current calculation

- **WHEN** an item calculated at 07/12/2026 06:00 has a contact by Fernanda Cavalcanti at 08/12/2026 10:30 in Recife with the result `VAI_VOLTAR_A_COMPRAR` and the next action "Ligar na segunda para fechar o pedido."
- **THEN** the contact state shows "Contato em 08/12/2026 por Fernanda Cavalcanti: Vai voltar a comprar. Próxima ação: Ligar na segunda para fechar o pedido." and no deadline

#### Scenario: Contact recorded before the result existed

- **WHEN** an item has a current contact by Fernanda Cavalcanti on 08/12/2026 with `resultado` and `proximaAcao` null
- **THEN** the contact state shows "Contato em 08/12/2026 por Fernanda Cavalcanti" and nothing else

#### Scenario: Contact of an earlier calculation

- **WHEN** a high-risk item calculated at 07/12/2026 06:00 has a contact recorded at 01/12/2026 09:00 and is late
- **THEN** the contact state shows "Contato atrasado" and "Último contato em 01/12/2026 por <nome>"

### Requirement: Filters by salesperson and segment

GERENTE and FINANCEIRO SHALL filter by salesperson ("Vendedor", first option "Todos os vendedores", then the list's salespeople by name or code) and every role SHALL filter by segment ("Segmento", first option "Todos os segmentos", then the list's segments). A filter SHALL be kept in the page address (`vendedor`, `segmento`), sent to the API, and restored on reload and on the browser back button. A VENDEDOR SHALL NOT see the salesperson filter, and the page SHALL NOT send `vendedor` for a VENDEDOR even when the address has it. A salesperson in the address that is not among the options SHALL stay selected and read "<código> (sem clientes em risco)". The filters SHALL stay on the page, with the focus where it was, while the list of a new filter loads and when it fails, so a filter can always be changed or cleared; they SHALL be hidden only when no risk was ever calculated. While the new list loads, the options of the previous answer stay.

#### Scenario: Manager filters by salesperson

- **WHEN** a GERENTE chooses "Patrícia" in "Vendedor"
- **THEN** the address gets `vendedor=Patrícia Lins`, the API is asked with `vendedor=Patrícia Lins`, and the list shows its answer

#### Scenario: Segment filter for every role

- **WHEN** a VENDEDOR chooses "Construtora" in "Segmento"
- **THEN** the API is asked with `segmento=Construtora` and without `vendedor`

#### Scenario: Salesperson ignores a pasted salesperson filter

- **WHEN** a VENDEDOR opens `/clientes-em-risco?vendedor=Juliana`
- **THEN** the page has no "Vendedor" filter and the API is asked without `vendedor`

#### Scenario: Back to all salespeople

- **WHEN** a GERENTE with a salesperson filter chooses "Todos os vendedores"
- **THEN** the address loses `vendedor` and the API is asked without it

#### Scenario: Filters stay while the list changes

- **WHEN** a GERENTE chooses a segment and the API has not answered the new list yet, or answers it with an error
- **THEN** "Vendedor" and "Segmento" stay on the page, the focus stays on "Segmento", and "Todos os segmentos" can be chosen

#### Scenario: Salesperson missing from the options

- **WHEN** a GERENTE opens the page with `vendedor=Rodrigo` and the options do not list Rodrigo
- **THEN** "Vendedor" keeps Rodrigo selected and reads "Rodrigo (sem clientes em risco)"

### Requirement: Only the late contacts

Every role SHALL have the filter "Só com contato atrasado", a checkbox beside the other filters, off by default. When on, the page SHALL list only the clients whose contact the API marks as late, keep `atrasado=1` in the page address, and restore it on reload and on the browser back button. The filter SHALL be applied in the browser, on the list of the other filters: it SHALL NOT be sent to the API, and turning it on or off SHALL NOT ask the API for the list again. The count SHALL show the number of clients after this filter.

#### Scenario: Manager shows only the late contacts

- **WHEN** a GERENTE with one late and one on-time client turns on "Só com contato atrasado"
- **THEN** the address gets `atrasado=1`, the list shows only the late client, the count reads "1 cliente", and the API is not asked again nor with `atrasado`

#### Scenario: Late filter from the address

- **WHEN** a VENDEDOR opens `/clientes-em-risco?atrasado=1&segmento=Construtora`
- **THEN** "Só com contato atrasado" is on, the API is asked with `segmento=Construtora` only, and only the late clients are listed

#### Scenario: No late contact

- **WHEN** "Só com contato atrasado" is on and no client of the list is late
- **THEN** the page shows "Nenhum cliente em risco com esses filtros." and keeps the filters visible

#### Scenario: Turning the late filter off

- **WHEN** the person turns "Só com contato atrasado" off
- **THEN** the address loses `atrasado` and every client of the list is shown again

### Requirement: Pages of 25 clients

The page SHALL show at most 25 clients at a time, in the API order, with the portal's pagination below the list when there is more than one page. The page SHALL be kept in the address as `pagina` (absent on page 1), so reload, sharing and the back button keep it. Changing any filter (salesperson, segment or "Só com contato atrasado") SHALL go back to page 1. A page before the first or after the last SHALL show the nearest existing page and move the address to it. The count SHALL show the total of clients after the filters, not the clients of the page. The API is not paged: changing the page SHALL NOT ask the API again.

#### Scenario: More than one page

- **WHEN** the list has 26 clients
- **THEN** the first page shows the first 25 in the API order, the count reads "26 clientes", and the pagination leads to page 2

#### Scenario: Second page

- **WHEN** the person opens page 2 of a list of 26 clients
- **THEN** the address has `pagina=2`, the page shows only the 26th client, and the API is not asked again

#### Scenario: Page out of range

- **WHEN** the person opens `/clientes-em-risco?pagina=9` and the list has 26 clients
- **THEN** the page shows page 2 and the address moves to `pagina=2`

#### Scenario: A filter goes back to page 1

- **WHEN** the person on page 2 changes the segment, the salesperson or "Só com contato atrasado"
- **THEN** the address loses `pagina` and the page shows the first clients of the new list

### Requirement: Stale calculation warning

When the calculation shown is more than 7 days before today, both days counted in Recife time, the page SHALL show, above the filters, the information "O cálculo desta semana não rodou. Mostrando o de DD/MM/AAAA." with the day of the calculation. A calculation of exactly 7 days before today SHALL NOT show it. Before any calculation the warning SHALL NOT be shown.

#### Scenario: Calculation of 8 days ago

- **WHEN** today is 15/12/2026 in Recife and the calculation was at 07/12/2026 06:00
- **THEN** the page shows "O cálculo desta semana não rodou. Mostrando o de 07/12/2026."

#### Scenario: Calculation of exactly 7 days ago

- **WHEN** today is 14/12/2026 in Recife and the calculation was at 07/12/2026 06:00
- **THEN** the page does not show "O cálculo desta semana não rodou."

#### Scenario: Day boundary in Recife

- **WHEN** it is 14/12/2026 23:30 in Recife (15/12/2026 in UTC) and the calculation was at 07/12/2026 06:00
- **THEN** the page does not show "O cálculo desta semana não rodou."

### Requirement: States of the page

While the API answers, the page SHALL announce "Carregando clientes em risco…", also while the browser is offline and the request waits. On a failure it SHALL show "Não foi possível carregar os clientes em risco. Tente de novo." with "Tentar de novo". When no risk was ever calculated it SHALL show "O risco ainda não foi calculado." and "A lista aparece depois do primeiro cálculo semanal.". When the calculation has no client, it SHALL show "Nenhum cliente com risco alto ou médio no último cálculo.", or "Nenhum cliente em risco com esses filtros." when a filter is in use, "Só com contato atrasado" included.

#### Scenario: Waiting for the API

- **WHEN** the API has not answered yet
- **THEN** the page announces "Carregando clientes em risco…"

#### Scenario: API failure and retry

- **WHEN** the API answers with a server error and the person chooses "Tentar de novo" after the API recovers
- **THEN** the page first shows the failure message and then the list

#### Scenario: Offline browser

- **WHEN** the browser is offline when the page opens
- **THEN** the page announces "Carregando clientes em risco…" and does not show the failure message

#### Scenario: No calculation yet

- **WHEN** the API answers `calculadoEm` null
- **THEN** the page shows "O risco ainda não foi calculado." and "A lista aparece depois do primeiro cálculo semanal." and no filters

#### Scenario: Nobody at risk

- **WHEN** the latest calculation has no client in the high or medium band and no filter is in use
- **THEN** the page shows "Nenhum cliente com risco alto ou médio no último cálculo."

#### Scenario: Filter without results

- **WHEN** a salesperson or segment filter is in use and the API returns no client
- **THEN** the page shows "Nenhum cliente em risco com esses filtros." and keeps the filters visible

### Requirement: Recording the contact attempt

GERENTE, for any client, and VENDEDOR, for the clients of their own portfolio (DistriLux answer to question 20, 08/12/2026), SHALL see "Registrar contato" on each client without a contact on the current calculation, named "Registrar contato com <empresa>". FINANCEIRO SHALL NOT see it. Choosing it SHALL open, in the page and without the browser's `confirm()`, a dialog titled "Registrar contato" with "Registre a tentativa de contato com <empresa>. O portal guarda a data e o seu nome, e o registro não pode ser desfeito.", the field "Resultado" (first option "Escolha o resultado", then "Vai voltar a comprar", "Sem interesse", "Problema com a DistriLux", "Não atendeu" and "Cliente perdido"), the field "Próxima ação" (up to 500 characters), "Cancelar" and "Registrar contato". Without a result the dialog SHALL say "Escolha o resultado." under "Resultado", and with a blank next action "Escreva a próxima ação." under "Próxima ação", and SHALL send nothing. Confirming SHALL send `POST /clientes-em-risco/{riscoId}/contato` once with `{ resultado, proximaAcao }` (the next action without spaces at the ends), show the recorded contact, the information "Contato com <empresa> registrado.", and move the focus to the recorded contact text. A recorded contact SHALL replace the item in every list kept in the cache, after any read of the lists still on the way is cancelled, so a late answer does not erase it. When the API answers 409 `CONTATO_JA_REGISTRADO`, the page SHALL show "O contato deste cliente já foi registrado."; on 409 `RISCO_DESATUALIZADO` or 404, "O risco foi recalculado. Atualize a lista."; in both cases the dialog closes and the message takes the focus at once, without waiting for the lists, which are read again. A list of another filter, or the salesperson's block, still on its first read when a contact is recorded SHALL finish loading. Any other failure SHALL keep the dialog open, with what was typed, and "Não foi possível registrar o contato. Tente de novo.". The page, the client profile and the salesperson's block SHALL share one implementation of this flow.

#### Scenario: Manager records a contact

- **WHEN** a GERENTE chooses "Registrar contato com Construtora Exemplo Ltda", chooses "Vai voltar a comprar", types "Ligar na segunda para fechar o pedido." and confirms
- **THEN** the API receives one contact for that risk with `{ "resultado": "VAI_VOLTAR_A_COMPRAR", "proximaAcao": "Ligar na segunda para fechar o pedido." }`, the dialog closes, the row shows "Contato em 08/12/2026 por Fernanda Cavalcanti: Vai voltar a comprar. Próxima ação: Ligar na segunda para fechar o pedido.", which has the focus, and the page shows "Contato com Construtora Exemplo Ltda registrado."

#### Scenario: Salesperson records a contact of their portfolio

- **WHEN** a VENDEDOR opens the page and chooses "Registrar contato com Construtora Exemplo Ltda"
- **THEN** the dialog "Registrar contato" opens with "Resultado" and "Próxima ação"

#### Scenario: Missing fields

- **WHEN** a GERENTE confirms without a result and with a next action of only spaces
- **THEN** the dialog shows "Escolha o resultado." and "Escreva a próxima ação." and nothing is sent

#### Scenario: Manager cancels

- **WHEN** a GERENTE opens the dialog and chooses "Cancelar"
- **THEN** nothing is sent and the row keeps "Registrar contato"

#### Scenario: Contact already recorded by someone else

- **WHEN** the API answers 409 with `CONTATO_JA_REGISTRADO`
- **THEN** the page shows "O contato deste cliente já foi registrado." and asks for the list again

#### Scenario: Outdated risk

- **WHEN** the API answers 409 with `RISCO_DESATUALIZADO`, or 404
- **THEN** the page shows "O risco foi recalculado. Atualize a lista." and asks for the list again

#### Scenario: Refusal while the lists are read again

- **WHEN** the API refuses the contact with 409 and the list read again takes a while to answer
- **THEN** the dialog closes and the message is shown, with the focus, before the list answers

#### Scenario: Another list still on its first read

- **WHEN** a contact is recorded while a list of another filter (or the salesperson's block) is still on its first read
- **THEN** that list finishes loading and shows its clients

#### Scenario: Late answer of an earlier read

- **WHEN** a read of the list started before the contact was recorded answers after it, without the contact
- **THEN** the row keeps the recorded contact

#### Scenario: Server failure while recording

- **WHEN** the API answers the contact with a server error
- **THEN** the dialog stays open with the chosen result, the typed next action and "Não foi possível registrar o contato. Tente de novo.", and the row keeps "Registrar contato"

#### Scenario: Finance cannot record

- **WHEN** a FINANCEIRO opens the page
- **THEN** no "Registrar contato" is shown

#### Scenario: Client with a contact of an earlier calculation

- **WHEN** a GERENTE sees an item whose contact is older than its calculation
- **THEN** the row shows "Registrar contato"

### Requirement: Phone width

The page MUST work at the 390 px width without horizontal scrolling and without accessibility violations, in the light and dark themes, with each client as a card that keeps every field of the table.

#### Scenario: Manager on the phone

- **WHEN** a GERENTE opens the page at 390 px
- **THEN** the page has no horizontal scrolling, each client is a card with its band, reason, last purchase, revenue and contact, and axe finds no violation
