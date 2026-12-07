## MODIFIED Requirements

### Requirement: Menu by role

The menu SHALL list the entries of the signed-in role, followed by "Sair". VENDEDOR sees "Clientes", "Clientes em risco" and "Meus pedidos". GERENTE sees "Painel do comercial", "Clientes em risco", "Clientes" and "Pedidos". FINANCEIRO sees "Fila do financeiro", "Clientes", "Clientes em risco" and "Pedidos". ADMINISTRADOR sees "Usuários". The initial page of each role SHALL retain its current destination.

#### Scenario: Each role sees its own menu

- **WHEN** a user of a given role is signed in
- **THEN** the menu shows that role's entries in the specified order, followed by "Sair"

#### Scenario: The initial page does not change

- **WHEN** a GERENTE signs in without a previously requested page
- **THEN** the portal shows "Painel do comercial", not "Clientes em risco"
