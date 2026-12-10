## ADDED Requirements

### Requirement: Expired contract warning on the profile

When the API answers the client's profile with a `contratoVencidoEm` date, the profile SHALL show "Contrato do cliente vencido em <dd/mm/aaaa>. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial." with that date. The portal MUST NOT compare the date with the browser's clock: the field being filled is what says the contract is expired. When `contratoVencidoEm` is `null`, the profile SHALL show nothing about the contract. The warning MUST NOT change "+ Novo pedido" or "Subir documento na triagem". A profile answer without the field, or with a value that is not a calendar date, SHALL be handled as a load failure.

#### Scenario: Client with an expired contract

- **WHEN** the person opens the profile of an active client whose `contratoVencidoEm` is `2026-12-09`
- **THEN** the profile shows "Contrato do cliente vencido em 09/12/2026. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial." and "+ Novo pedido" still opens a new order

#### Scenario: Client without an expired contract

- **WHEN** the person opens the profile of a client whose `contratoVencidoEm` is `null`
- **THEN** the profile shows no contract warning and "+ Novo pedido" behaves as before

#### Scenario: Invalid contract date in the answer

- **WHEN** the API answers the profile with `contratoVencidoEm` `09/12/2026`
- **THEN** the portal does not show the profile and shows the load failure
