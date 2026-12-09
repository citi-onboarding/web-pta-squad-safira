## ADDED Requirements

### Requirement: Link from the high-risk card to the clients at risk

When a risk calculation exists, the card "Clientes em risco alto" of the "Semana" tab SHALL end with the link "Ver lista", which opens `/clientes-em-risco`. Without a calculation the card SHALL show no link.

#### Scenario: Manager opens the list from the dashboard

- **WHEN** the GERENTE chooses "Ver lista" on the card "Clientes em risco alto"
- **THEN** the portal opens the page "Clientes em risco"

#### Scenario: No calculation yet

- **WHEN** the week summary has no risk calculation
- **THEN** the card shows "O risco ainda não foi calculado." and no "Ver lista"
