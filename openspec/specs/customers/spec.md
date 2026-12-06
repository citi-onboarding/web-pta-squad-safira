# customers Specification

## Purpose

Lets salespeople, the sales manager, and the finance team find a client of the portfolios they may see and read the client's profile and credit position, so they know whether and how much the client can buy.

## Requirements

### Requirement: Access to the client area by role

The portal SHALL show the "Clientes" menu entry and open the client list and the client profiles to VENDEDOR, GERENTE, and FINANCEIRO. For GERENTE the entry SHALL come after "Painel do comercial", and for FINANCEIRO after "Fila do financeiro", so their initial page does not change. ADMINISTRADOR MUST NOT see the entry, and opening a client address MUST show the access denied message.

#### Scenario: Manager sees the client entry

- **WHEN** a sales manager is signed in
- **THEN** the menu shows "Painel do comercial" and "Clientes", in this order, and "Sair"

#### Scenario: Finance sees the client entry

- **WHEN** a finance user is signed in
- **THEN** the menu shows "Fila do financeiro" and "Clientes", in this order, and "Sair"

#### Scenario: Salesperson opens a client profile

- **WHEN** a salesperson opens the address of a client profile
- **THEN** the portal shows the profile, not the access denied message, and "Clientes" stays marked as the current menu entry

#### Scenario: Administrator opens the client area

- **WHEN** an administrator opens the client list or a client profile address
- **THEN** the portal shows "Você não tem acesso a esta página" and the menu has no "Clientes" entry

### Requirement: Client list on opening

When the list opens without a search, the portal SHALL show the clients of the signed-in user's portfolio as the API returns them, without asking for a term. For a salesperson it SHALL say "Mostrando só a sua carteira (N clientes)." with N the total returned by the API, and "Mostrando só a sua carteira (1 cliente)." when the total is 1; for the other roles it SHALL say "Clientes de todas as carteiras.".

#### Scenario: Salesperson opens the list

- **WHEN** salesperson Patrícia opens "Clientes" and the API returns 28 clients in total
- **THEN** the list shows her clients and the text "Mostrando só a sua carteira (28 clientes)."

#### Scenario: Salesperson search with a single result

- **WHEN** salesperson Patrícia searches "92.445.886/0001-03" and the API returns 1 client in total
- **THEN** the list shows the text "Mostrando só a sua carteira (1 cliente)." in the singular

#### Scenario: Manager opens the list

- **WHEN** a sales manager opens "Clientes"
- **THEN** the list shows the clients returned by the API and the text "Clientes de todas as carteiras."

### Requirement: Search while typing

The portal SHALL search the term typed in the field "Buscar por nome, código ou CNPJ (com ou sem pontuação)" after the person stops typing for a short pause, without a button, and send the term to the API as typed. Clearing the field SHALL show the whole portfolio again. The term SHALL be kept in the page address, so reloading the page or coming back from a profile shows the same search.

#### Scenario: Searching by part of the name

- **WHEN** the salesperson types "exemplo" and stops typing
- **THEN** the portal asks the API for clients matching "exemplo" and lists the clients it returns

#### Scenario: Name, code, and CNPJ find the same client

- **WHEN** the salesperson searches, one at a time, for "exemplo", "C9001", "11.222.333/0001-81", and "11222333000181"
- **THEN** each search lists the same client returned by the API

#### Scenario: Typing quickly

- **WHEN** the salesperson types "exe" and, before the pause, completes "exemplo"
- **THEN** the portal asks the API only for "exemplo"

#### Scenario: Coming back from a profile

- **WHEN** the salesperson searched for "exemplo", opened a client, and used "← Clientes"
- **THEN** the field shows "exemplo" and the list shows the same results

#### Scenario: Clearing the search

- **WHEN** the salesperson clears the field
- **THEN** the list shows the whole portfolio again

#### Scenario: The field follows the address

- **WHEN** the salesperson is on the search for "exemplo" and chooses "Clientes" in the menu
- **THEN** the field is empty and the list shows the whole portfolio

### Requirement: Client list content

Each listed client SHALL show the code, the company name, the CNPJ formatted as 00.000.000/0000-00, the city and state, the status (Ativo, Bloqueado, or Inativo, always with its text), and the available credit in reais (R$ 1.234,56), negative amounts with a minus sign. The salesperson name SHALL be shown for GERENTE and FINANCEIRO and MUST NOT be shown for VENDEDOR. Choosing a client SHALL open its profile. At the 390 px phone width the list MUST not need horizontal scrolling.

#### Scenario: Values of a listed client

- **WHEN** the API returns the client C9001, "Construtora Exemplo Ltda", CNPJ 11222333000181, Recife/PE, status ATIVO, salesperson Patrícia Lima, available credit 1200000 cents
- **THEN** the list shows "C9001", "Construtora Exemplo Ltda", "11.222.333/0001-81", "Recife/PE", "Ativo", and "R$ 12.000,00"

#### Scenario: Negative available credit

- **WHEN** a listed client has an available credit of -250000 cents
- **THEN** the list shows "-R$ 2.500,00"

#### Scenario: Salesperson does not see the salesperson column

- **WHEN** a salesperson sees the list
- **THEN** no client shows a salesperson name

#### Scenario: Manager sees the salesperson

- **WHEN** a sales manager sees the list
- **THEN** each client shows its salesperson name, or its salesperson code when the API returns no name

#### Scenario: Opening a profile

- **WHEN** the salesperson chooses "Construtora Exemplo Ltda" in the list
- **THEN** the portal opens that client's profile

### Requirement: Client list states

The list SHALL announce that it is loading while it waits for the API, on opening and on every new search, and MUST NOT show the results or messages of the previous search while it waits. When the API returns no client without a term, it SHALL show "Nenhum cliente na sua carteira." for VENDEDOR and "Nenhum cliente cadastrado." for GERENTE and FINANCEIRO. When the API returns no client for a term, it SHALL show "Nenhum cliente encontrado na sua busca.". When the total is larger than the clients shown, it SHALL show "Mostrando N de T. Refine a busca.". When the API fails, it SHALL show a message that says what happened, without technical codes, and a "Tentar de novo" action that asks again.

#### Scenario: Waiting for the API

- **WHEN** the list is waiting for the API
- **THEN** the portal shows that it is loading

#### Scenario: Waiting for a new search

- **WHEN** the salesperson already sees the results for "exemplo" and searches for "não existe" while the API has not answered
- **THEN** the portal shows that it is loading and no longer shows the results for "exemplo"

#### Scenario: Empty portfolio

- **WHEN** the API returns no client without a term
- **THEN** the portal shows "Nenhum cliente na sua carteira." for a salesperson and "Nenhum cliente cadastrado." for a sales manager

#### Scenario: No client found

- **WHEN** the API returns no client for "não existe"
- **THEN** the portal shows "Nenhum cliente encontrado na sua busca."

#### Scenario: More matches than shown

- **WHEN** the API returns 60 clients and a total of 120
- **THEN** the portal shows the 60 clients and "Mostrando 60 de 120. Refine a busca."

#### Scenario: API failure

- **WHEN** the API answers with a server error
- **THEN** the portal shows "Não foi possível carregar os clientes. Tente de novo." and "Tentar de novo" asks the API again

### Requirement: Client profile

The profile SHALL show the company name, the status chip, the code, the CNPJ formatted, the segment, the city and state, and the salesperson name (or code), with a "← Clientes" link back to the list. It SHALL show the time of the last successful client synchronization as "Dados de dd/mm/aaaa hh:mm" when the API returns it.

#### Scenario: Profile of a client

- **WHEN** the salesperson opens the profile of "Construtora Exemplo Ltda"
- **THEN** the portal shows the name as the page title, "Ativo", "C9001", "11.222.333/0001-81", "Construtora", "Recife/PE", "Patrícia Lima", and "← Clientes"

#### Scenario: Data freshness

- **WHEN** the API returns the last successful client synchronization at 27/11/2026 10:00 in Recife
- **THEN** the profile shows "Dados de 27/11/2026 10:00"

### Requirement: Credit summary

The profile SHALL show the available credit in reais as the most prominent value, the sum "Limite de crédito − Em aberto − Vencido = Disponível" with each value in reais as returned by the API (RN-01, RN-13), and a bar of how much of the limit is used. A negative available credit SHALL be shown with a minus sign and the text "Acima do limite", never by color alone.

#### Scenario: Client with open and overdue receivables

- **WHEN** the API returns a limit of 2000000, open 500000, overdue 300000, and available 1200000 cents
- **THEN** the profile shows "R$ 12.000,00" as available, and "R$ 20.000,00", "R$ 5.000,00", and "R$ 3.000,00" in the sum

#### Scenario: Available credit matches the API

- **WHEN** the API returns an available credit of 987654 cents
- **THEN** the profile shows "R$ 9.876,54", the value calculated by the back end, without recalculating it

#### Scenario: Client above the limit

- **WHEN** the API returns an available credit of -250000 cents
- **THEN** the profile shows "-R$ 2.500,00" and "Acima do limite"

### Requirement: Overdue receivables

The profile SHALL list the overdue receivables returned by the API with number, installment, due date (dd/mm/aaaa), days overdue, and amount in reais, in the order returned, or "Nenhum título vencido." when there is none.

#### Scenario: Client with an overdue receivable

- **WHEN** the API returns the receivable NF-1201, installment 2, due 17/11/2026, 10 days overdue, 300000 cents
- **THEN** the profile lists "NF-1201", "2", "17/11/2026", "10 dias", and "R$ 3.000,00"

#### Scenario: Client without overdue receivables

- **WHEN** the API returns no overdue receivable
- **THEN** the profile shows "Nenhum título vencido."

### Requirement: New order from the profile

For an ATIVO client the profile SHALL offer "+ Novo pedido" to VENDEDOR and GERENTE, leading to the "Novo pedido" page for that client. For a BLOQUEADO or INATIVO client the action MUST be disabled and the profile SHALL show the status prominently and the reason next to the action: "Cliente bloqueado: não pode receber pedido novo." or "Cliente inativo: não pode receber pedido novo." (RN-02). FINANCEIRO MUST NOT see the action, because finance does not create orders (PRD 4.2). Until the order screen exists, the "Novo pedido" page SHALL show only its title.

#### Scenario: Active client

- **WHEN** the salesperson opens the profile of an active client and chooses "+ Novo pedido"
- **THEN** the portal opens the "Novo pedido" page for that client

#### Scenario: Blocked client

- **WHEN** the salesperson opens the profile of a blocked client
- **THEN** "+ Novo pedido" is disabled and the profile shows "Bloqueado" and "Cliente bloqueado: não pode receber pedido novo."

#### Scenario: Inactive client

- **WHEN** the salesperson opens the profile of an inactive client
- **THEN** "+ Novo pedido" is disabled and the profile shows "Cliente inativo: não pode receber pedido novo."

#### Scenario: Finance opens a profile

- **WHEN** a finance user opens the profile of an active client
- **THEN** the profile shows no "+ Novo pedido" action

### Requirement: Document triage from the profile

The profile SHALL offer "Subir documento na triagem" to VENDEDOR and GERENTE, leading to the "Triagem de documentos" page for that client (prototype 3.3). FINANCEIRO MUST NOT see the action, because the triage is not in the finance menu. Until the triage screen exists, the "Triagem de documentos" page SHALL show only its title.

#### Scenario: Salesperson goes to the triage

- **WHEN** the salesperson chooses "Subir documento na triagem" on a profile
- **THEN** the portal opens the "Triagem de documentos" page for that client

#### Scenario: Finance does not see the triage action

- **WHEN** a finance user opens a profile
- **THEN** the profile shows no "Subir documento na triagem" action

### Requirement: Client orders in the portal

The profile SHALL show the block "Pedidos deste cliente no portal". While orders are not recorded by the portal, the block SHALL say "Nenhum pedido no portal ainda.".

#### Scenario: No order in the portal yet

- **WHEN** the salesperson opens any profile
- **THEN** the profile shows "Pedidos deste cliente no portal" and "Nenhum pedido no portal ainda."

### Requirement: Client outside the portfolio

When the API answers 404 for a client, or 400 because the address does not hold a valid client id, the portal SHALL show "Cliente não encontrado." with "← Clientes", without telling whether the client exists in another portfolio (RN-08).

#### Scenario: Salesperson opens a client of another portfolio

- **WHEN** salesperson Patrícia opens the address of a client of another salesperson and the API answers 404
- **THEN** the portal shows "Cliente não encontrado." and "← Clientes", and no data of that client

#### Scenario: Address without a valid client id

- **WHEN** the salesperson opens "/clientes/abc" and the API answers 400
- **THEN** the portal shows "Cliente não encontrado." and "← Clientes"

#### Scenario: Screen reader names the page of a missing client

- **WHEN** the profile shows "Cliente não encontrado." or the profile API failure
- **THEN** the page has a level 1 heading "Ficha do cliente", read only by screen readers, and nothing changes on the screen

### Requirement: Profile states

The profile SHALL announce that it is loading while it waits for the API, and on an API failure other than 404 SHALL show "Não foi possível carregar o cliente. Tente de novo." with "Tentar de novo". It SHALL show a reserved place for the churn risk with the text "O risco de deixar de comprar aparece aqui quando estiver calculado.".

#### Scenario: Profile API failure

- **WHEN** the API answers the profile with a server error
- **THEN** the portal shows "Não foi possível carregar o cliente. Tente de novo." and "Tentar de novo"

#### Scenario: Churn risk not available yet

- **WHEN** the salesperson opens any profile
- **THEN** the profile shows "O risco de deixar de comprar aparece aqui quando estiver calculado."

### Requirement: Phone width

The client list and the client profile MUST work at the 390 px width without horizontal scrolling and without accessibility violations.

#### Scenario: Profile on the phone

- **WHEN** the salesperson opens a profile at 390 px
- **THEN** the page has no horizontal scrolling and no accessibility violation
