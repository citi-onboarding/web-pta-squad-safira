## MODIFIED Requirements

### Requirement: Menu by role

The menu SHALL list the entries of the signed-in role, followed by "Sair". VENDEDOR sees "Clientes", "Clientes em risco" and "Meus pedidos". GERENTE sees "Painel do comercial", "Clientes em risco", "Contratos e avisos" (FRONT-09, `add-contracts-screen`), "Clientes" and "Pedidos", the prototype's order. FINANCEIRO sees "Clientes", "Clientes em risco", "Pedidos" and "Painel do comercial" (FRONT-07). ADMINISTRADOR sees "Usuários" and "Sincronização com o ERP". "Fila do financeiro" SHALL stay out of every menu until the finance queue (US-008) is delivered. Until then, opening `/fila` SHALL take a signed-in user to the initial page of their role. The initial page of each role SHALL retain its current destination. A page opened from another entry's list SHALL keep that entry marked when the list sends its address in the navigation state key of its own (`origin`), compared ignoring letter case.

#### Scenario: Each role sees its own menu

- **WHEN** a user of a given role is signed in
- **THEN** the menu shows that role's entries in the specified order, followed by "Sair"

#### Scenario: The initial page does not change

- **WHEN** a GERENTE signs in without a previously requested page
- **THEN** the portal shows "Painel do comercial", not "Clientes em risco"
