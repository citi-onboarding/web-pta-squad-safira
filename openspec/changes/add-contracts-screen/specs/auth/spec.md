## MODIFIED Requirements

### Requirement: Menu by role

The menu SHALL list the entries of the signed-in role, followed by "Sair". VENDEDOR sees "Clientes" and "Meus pedidos". GERENTE sees "Painel do comercial", "Contratos e avisos", "Clientes", and "Pedidos" (the prototype's order). FINANCEIRO sees "Fila do financeiro", "Clientes", "Pedidos", and "Painel do comercial". ADMINISTRADOR sees "Usuários". The initial page of each role SHALL retain its current destination.

#### Scenario: Each role sees its own menu

- **WHEN** a user of a given role is signed in
- **THEN** the menu shows that role's entries in the specified order, followed by "Sair"

#### Scenario: Finance opens the dashboard

- **WHEN** a FINANCEIRO signs in and chooses "Painel do comercial" in the menu
- **THEN** the portal shows the dashboard and not the access-denied message

#### Scenario: Manager opens the contracts

- **WHEN** a GERENTE signs in and chooses "Contratos e avisos" in the menu
- **THEN** the portal shows "Contratos de fornecimento" and the menu marks "Contratos e avisos" as the current page
