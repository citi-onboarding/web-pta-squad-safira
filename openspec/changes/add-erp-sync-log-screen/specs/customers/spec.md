## MODIFIED Requirements

### Requirement: Access to the client area by role

The portal SHALL show the "Clientes" menu entry and open the client list and the client profiles to VENDEDOR, GERENTE, and FINANCEIRO. For GERENTE the entry SHALL come after "Painel do comercial", so the manager's initial page does not change, and for FINANCEIRO it SHALL be the first entry, followed by "Pedidos" and "Painel do comercial", because "Clientes" is the finance initial page. ADMINISTRADOR MUST NOT see the entry, and opening a client address MUST show the access denied message.

#### Scenario: Manager sees the client entry

- **WHEN** a sales manager is signed in
- **THEN** the menu shows "Painel do comercial" and "Clientes", in this order, and "Sair"

#### Scenario: Finance sees the client entry

- **WHEN** a finance user is signed in
- **THEN** the menu shows "Clientes" and "Pedidos", in this order, and "Sair"

#### Scenario: Salesperson opens a client profile

- **WHEN** a salesperson opens the address of a client profile
- **THEN** the portal shows the profile, not the access denied message, and "Clientes" stays marked as the current menu entry

#### Scenario: Administrator opens the client area

- **WHEN** an administrator opens the client list or a client profile address
- **THEN** the portal shows "Você não tem acesso a esta página" and the menu has no "Clientes" entry
