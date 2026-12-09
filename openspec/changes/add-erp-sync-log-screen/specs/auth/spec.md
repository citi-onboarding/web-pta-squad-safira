## MODIFIED Requirements

### Requirement: Initial page by role

After signing in without a previously requested page, the portal SHALL show the initial page of the user's role, which is the first entry of its menu: VENDEDOR goes to "Clientes", GERENTE goes to "Painel do comercial", FINANCEIRO goes to "Clientes", and ADMINISTRADOR goes to "Usuários".

#### Scenario: Salesperson signs in

- **WHEN** a VENDEDOR signs in from the sign-in screen
- **THEN** the portal shows the "Clientes" page

#### Scenario: Manager signs in

- **WHEN** a GERENTE signs in from the sign-in screen
- **THEN** the portal shows the "Painel do comercial" page

#### Scenario: Finance signs in

- **WHEN** a FINANCEIRO signs in from the sign-in screen
- **THEN** the portal shows the "Clientes" page

#### Scenario: Administrator signs in

- **WHEN** an ADMINISTRADOR signs in from the sign-in screen
- **THEN** the portal shows the "Usuários" page

### Requirement: Menu by role

The menu SHALL list the entries of the signed-in role, followed by "Sair". VENDEDOR sees "Clientes" and "Meus pedidos". GERENTE sees "Painel do comercial", "Clientes", and "Pedidos". FINANCEIRO sees "Clientes", "Pedidos", and "Painel do comercial" (FRONT-07). ADMINISTRADOR sees "Usuários" and "Sincronização com o ERP". "Fila do financeiro" SHALL stay out of every menu until the finance queue (US-008) is delivered. Until then, opening `/fila` SHALL take a signed-in user to the initial page of their role, so a saved link does not end on a page with no way forward.

#### Scenario: Each role sees its own menu

- **WHEN** a user of a given role is signed in
- **THEN** the menu shows that role's entries in the specified order, followed by "Sair"

#### Scenario: Finance does not see the finance queue

- **WHEN** a FINANCEIRO is signed in
- **THEN** the menu does not show "Fila do financeiro", and opening `/fila` takes them to "Clientes", their initial page
