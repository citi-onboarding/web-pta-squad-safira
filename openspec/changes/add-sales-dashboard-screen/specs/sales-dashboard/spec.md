## ADDED Requirements

### Requirement: Dashboard page

The "Painel do comercial" page SHALL be open to GERENTE and FINANCEIRO. It SHALL show the title "Painel do comercial", the time of the last receivables sync as "Títulos sincronizados em {dd/mm/aaaa hh:mm}" in Recife time ("Títulos ainda não sincronizados." when there is none), and two tabs, "Semana" and "Clientes em atraso". The chosen tab SHALL be kept in the address (`aba=atraso` for "Clientes em atraso"; no parameter for "Semana"). The page SHALL NOT show a "Evolução mensal" tab.

#### Scenario: Manager opens the dashboard

- **WHEN** a GERENTE opens `/painel`
- **THEN** the page shows "Painel do comercial", the sync time, and the "Semana" tab selected

#### Scenario: Tab in the address

- **WHEN** someone opens `/painel?aba=atraso`
- **THEN** the "Clientes em atraso" tab is selected

#### Scenario: Never synchronized

- **WHEN** the week has no receivables sync time
- **THEN** the page shows "Títulos ainda não sincronizados."

### Requirement: Week navigation

The "Semana" tab SHALL show "Semana de {dd/mm} a {dd/mm}" for the week the server answered, with "‹" for the previous week and "›" for the next one. Without `data` in the address the page SHALL ask for the current week. "‹" and "›" SHALL put the Monday of the chosen week in the address as `data=AAAA-MM-DD`, so the link opens the same week. When the week ends today or later by the server's clock, "›" SHALL be disabled and the heading SHALL say "(semana atual, até hoje)". While another week loads, the heading SHALL already name the chosen week, "‹" and "›" SHALL stay in place, and the numbers of the week on screen SHALL stay visible and be marked busy; if that week fails, its error SHALL appear under the navigation.

#### Scenario: Current week

- **WHEN** the dashboard opens without `data`
- **THEN** it shows the current week with "(semana atual, até hoje)" and "›" disabled

#### Scenario: Going back two weeks

- **WHEN** the manager presses "‹" twice
- **THEN** the address has the Monday two weeks earlier as `data` and the numbers of that week are shown

#### Scenario: Pressing "‹" while a week loads

- **WHEN** the manager presses "‹" twice before the previous week answers
- **THEN** the address has the Monday two weeks earlier, the heading names that week, the pressed button keeps the focus, and the current numbers stay visible and marked busy

#### Scenario: A past week fails

- **WHEN** the manager presses "‹" and that week answers an error
- **THEN** the heading names that week, "›" is still offered, and the error with "Tentar de novo" is shown under it

#### Scenario: Past week from the address

- **WHEN** someone opens `/painel?data=2026-11-18`
- **THEN** the page asks for that week and "›" is enabled

### Requirement: Weekly sales

The "Semana" tab SHALL show "Vendas da semana" with the subtitle "Pedidos feitos na semana", the amount of the week, and the comparison with the previous week: "▲ {p}% · {difference}" when it grew, "▼ {p}% · {difference}" when it fell, and "0,0%" without an arrow when the rounded change is zero, together with the previous week's amount. Screen readers SHALL hear "alta de", "queda de" or "sem variação". Without a percentage, it SHALL show "Sem vendas na semana anterior para comparar." when the previous week is zero and "Comparação indisponível: saldo de vendas negativo na semana anterior." when it is negative. The gauge of `DESIGN.md` SHALL scale to 25% above the larger week, rounded up to the next R$ 100.000 and at least R$ 100.000, and SHALL never carry a number alone: the amounts are always written beside it.

#### Scenario: Sales grew

- **WHEN** the week has R$ 1.125,00 and the previous week R$ 1.000,00
- **THEN** the page shows "▲ 12,5% · R$ 125,00" and screen readers hear "alta de"

#### Scenario: Sales fell

- **WHEN** the change is −20,0%
- **THEN** the page shows "▼ 20,0%" with the difference and screen readers hear "queda de"

#### Scenario: No change after rounding

- **WHEN** the change rounds to 0,0%
- **THEN** no arrow is shown and screen readers hear "sem variação"

#### Scenario: No sales in the previous week

- **WHEN** the previous week is zero
- **THEN** the page shows "Sem vendas na semana anterior para comparar."

#### Scenario: Negative previous week

- **WHEN** the previous week is negative
- **THEN** the page shows "Comparação indisponível: saldo de vendas negativo na semana anterior."

#### Scenario: Gauge scale

- **WHEN** the weeks have R$ 412.345,00 and R$ 380.000,00
- **THEN** the gauge ends at R$ 600.000,00

### Requirement: Today's overdue and risk counts

The "Semana" tab SHALL show "Clientes em atraso" with the number of overdue clients and their overdue amount, and "Clientes em risco alto" with the high-risk count, "{n} entre alto e médio" and the calculation date, both marked as of today whatever the week. "Ver lista" on the overdue card SHALL open the "Clientes em atraso" tab. Without a risk calculation the risk card SHALL show "O risco ainda não foi calculado.". The risk card's "Ver lista" to "Clientes em risco" comes with `add-churn-risk-screen`.

#### Scenario: Counts of today on a past week

- **WHEN** a past week is shown
- **THEN** the overdue and risk cards still say they are as of today

#### Scenario: Risk not calculated

- **WHEN** the risk calculation time is null
- **THEN** the risk card shows "O risco ainda não foi calculado."

#### Scenario: Open the overdue list

- **WHEN** the manager presses "Ver lista" on the overdue card
- **THEN** the "Clientes em atraso" tab is selected

### Requirement: Sales by salesperson and by state

The "Semana" tab SHALL list "Por vendedor" and "Por estado" in the server's order, each entry with its amount written and a bar as long as its share of the largest amount. A salesperson without a portal user (`vendedorNome` null) SHALL show the ERP name with "Sem vendedor ativo". A zero or negative amount SHALL draw an empty bar. A week without sales SHALL show "Nenhuma venda nesta semana.".

#### Scenario: Salesperson without a portal user

- **WHEN** an entry has no salesperson name
- **THEN** it shows the ERP name and "Sem vendedor ativo"

#### Scenario: Negative amount

- **WHEN** an entry is negative
- **THEN** its amount is written and its bar is empty

#### Scenario: Week without sales

- **WHEN** both lists are empty
- **THEN** each shows "Nenhuma venda nesta semana."

### Requirement: Overdue clients tab

The "Clientes em atraso" tab SHALL list the overdue clients in the server's order with the client name and ERP code, the salesperson, the overdue amount and the largest delay as "{n} dias" ("1 dia" for one), 25 per page with the page in the address (`pagina`). A filter SHALL offer "Todas as carteiras" and each salesperson code of the list, labelled with the salesperson's portal name when there is one; choosing one SHALL put the code in the address (`vendedor`) and ask the server for that salesperson only, back on page 1. Without overdue clients it SHALL show "Nenhum cliente em atraso." (or "Nenhum cliente em atraso nesta carteira." when filtered).

#### Scenario: Filter by an accented salesperson name

- **WHEN** the manager chooses "Patrícia Lins"
- **THEN** the address has `vendedor=Patr%C3%ADcia+Lins` and the server is asked for that salesperson

#### Scenario: More than 25 clients

- **WHEN** the list has 30 clients
- **THEN** the first page shows 25 and page 2 shows the other 5

#### Scenario: No overdue client

- **WHEN** the list is empty
- **THEN** the tab shows "Nenhum cliente em atraso."

### Requirement: Overdue receivables of a client

Opening a client of the overdue list SHALL show, below it on the same screen, its overdue receivables with number and installment, due date, days late and amount, read from the client profile only when opened. A failure SHALL show an error with "Tentar de novo" in that place.

#### Scenario: Opening a client

- **WHEN** the manager opens "Delta Construções Ltda"
- **THEN** its overdue receivables are shown under it and the profile is asked for only then

#### Scenario: Receivables fail to load

- **WHEN** the client profile answers an error
- **THEN** an error with "Tentar de novo" is shown in place of the receivables

### Requirement: Contract notices

For a GERENTE the page SHALL show, above the tabs, "{n} aviso(s) pedem ação" with the contracts in "Avisar" or "Prazo de aviso vencido": client, then "Contrato {número} · Avisar até {data limite do aviso}" or "Contrato {número} · Prazo de aviso vencido em {data limite do aviso}", so the date appears once, and the text "Ao vencer, o cliente fica bloqueado no ERP.". Without such contracts the box SHALL NOT be shown. A FINANCEIRO SHALL NOT see the box and the page SHALL NOT ask for contracts. The box SHALL NOT offer "Marcar como tratado".

#### Scenario: Manager with notices

- **WHEN** a GERENTE opens the dashboard and two contracts need action
- **THEN** the box shows "2 avisos pedem ação" with both contracts, each with its status and date once, and the blocking text

#### Scenario: No notices

- **WHEN** no contract is in "Avisar" or "Prazo de aviso vencido"
- **THEN** no notice box is shown

#### Scenario: Finance

- **WHEN** a FINANCEIRO opens the dashboard
- **THEN** no notice box is shown and contracts are not requested

### Requirement: Loading, error and refresh

Each block (week, overdue list, notices) SHALL show its own loading state, and on failure an error with "Tentar de novo" that asks again, without hiding the other blocks. Money SHALL be written as R$ 1.234,56. While the page is open the portal SHALL ask the server again every minute and when the window regains focus, so a new sync shows without reloading.

#### Scenario: Week fails

- **WHEN** the week answers an error
- **THEN** the week shows an error with "Tentar de novo" and the notices still show

#### Scenario: New data after a sync

- **WHEN** a minute passes with the dashboard open and the server has a newer sync time
- **THEN** the page shows the new sync time without a reload
