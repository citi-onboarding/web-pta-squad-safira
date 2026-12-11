## ADDED Requirements

### Requirement: Pending notices in the menu

For a GERENTE the menu entry "Contratos e avisos" SHALL show the number of pending notices, the contracts and the orders of `GET /avisos` together, read aloud as "{n} aviso(s) pendente(s)". With no pending notice, or while the notices load or fail, the entry SHALL show no number. Other roles SHALL NOT request the notices. The number SHALL follow the notices on the dashboard: marking a notice as handled lowers it.

#### Scenario: Manager with pending notices

- **WHEN** a GERENTE is signed in and the server lists two contracts and one order
- **THEN** "Contratos e avisos" shows 3, read as "3 avisos pendentes"

#### Scenario: No pending notice

- **WHEN** the server lists no notice
- **THEN** "Contratos e avisos" shows no number

#### Scenario: Other roles

- **WHEN** a VENDEDOR, FINANCEIRO, or ADMINISTRADOR is signed in
- **THEN** the portal does not request the notices
