## ADDED Requirements

### Requirement: Handled notices

Below the list, the contracts page SHALL show "Avisos tratados" with one line per contract whose notice was handled, in the server's order: "Contrato {número}: tratado por {nome} em {dd/mm/aaaa}", the day of `avisoTratadoEm` in Recife, also when the time has more than three fractional digits. Saving a contract SHALL read the notices again, so the dashboard box and the menu count follow it. Without handled notices the block SHALL NOT be shown. The block SHALL list every handled notice, whatever the chosen status filter or page.

#### Scenario: A handled notice

- **WHEN** the server lists `CT-SEED-02` with `avisoTratadoEm` "2026-12-10T13:00:00.000Z" and `avisoTratadoPorNome` "Fernanda Cavalcanti"
- **THEN** "Avisos tratados" reads "Contrato CT-SEED-02: tratado por Fernanda Cavalcanti em 10/12/2026"

#### Scenario: Day in Recife

- **WHEN** a notice was handled at "2026-12-11T01:30:00.000Z"
- **THEN** the line reads "em 10/12/2026", the day in Recife

#### Scenario: Time with microseconds

- **WHEN** a notice was handled at "2026-12-10T13:00:00.123456Z"
- **THEN** the line reads "em 10/12/2026" and the page loads

#### Scenario: Saving a contract

- **WHEN** the GERENTE saves a contract
- **THEN** the portal reads the notices again with the contract list

#### Scenario: No handled notice

- **WHEN** no listed contract has a handled notice
- **THEN** the page shows no "Avisos tratados" block

#### Scenario: Status filter

- **WHEN** the GERENTE filters the list by "Em dia" and a handled contract is in "Avisar"
- **THEN** "Avisos tratados" still shows that contract
