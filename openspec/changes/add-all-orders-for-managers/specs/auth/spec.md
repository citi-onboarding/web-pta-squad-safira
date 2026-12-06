## MODIFIED Requirements

### Requirement: Menu by role

The menu SHALL list the entries of the signed-in role, followed by "Sair". VENDEDOR sees "Clientes" and "Meus pedidos". GERENTE sees "Painel do comercial", "Clientes", and "Pedidos". FINANCEIRO sees "Fila do financeiro", "Clientes", and "Pedidos". ADMINISTRADOR sees "Usuários". The initial page of each role SHALL retain its current destination.

#### Scenario: Each role sees its own menu

- **WHEN** a user of a given role is signed in
- **THEN** the menu shows that role's entries in the specified order, followed by "Sair"
