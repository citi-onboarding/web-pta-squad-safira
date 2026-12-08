## ADDED Requirements

### Requirement: High-risk clients on the salesperson's initial page

A signed-in VENDEDOR who opens `/clientes` SHALL see, above the client search, a block with the level 2 heading "Clientes em risco", the text "Clientes da sua carteira com risco alto de deixar de comprar." and the time of the latest calculation as "Calculado em DD/MM/AAAA HH:mm" in Recife time. The block SHALL list only the high-band clients the API returns for the session's portfolio, in the order the API returns them, and SHALL end with a link "Ver todos os clientes em risco" to `/clientes-em-risco`. The request SHALL carry no `vendedor` and no `segmento`. GERENTE and FINANCEIRO SHALL NOT see the block, and their `/clientes` SHALL NOT ask the API for risks.

#### Scenario: Salesperson with a high-risk client

- **WHEN** a VENDEDOR opens `/clientes` and the API returns a calculation of 07/12/2026 06:00 in Recife with "Construtora Exemplo Ltda" in the high band and "Elétrica Exemplo Ltda" in the medium band
- **THEN** the block shows "Calculado em 07/12/2026 06:00", lists "Construtora Exemplo Ltda" and does not list "Elétrica Exemplo Ltda"

#### Scenario: Only the session's portfolio is asked

- **WHEN** a VENDEDOR opens `/clientes`
- **THEN** the portal asks `GET /clientes-em-risco` with no query parameters

#### Scenario: Manager opens the client list

- **WHEN** a GERENTE opens `/clientes`
- **THEN** the page shows no "Clientes em risco" block and asks the API for nothing about risks

#### Scenario: Link to the full list

- **WHEN** the salesperson chooses "Ver todos os clientes em risco"
- **THEN** the portal opens `/clientes-em-risco`

### Requirement: Content of each client in the salesperson's block

Each listed client SHALL show the company name as a link to its profile and the main reason. It SHALL also show the contact state: "Contato registrado em DD/MM/AAAA HH:mm por {name}" when a contact was recorded at or after the client's calculation; otherwise "Contato atrasado" in words with an icon when the API marks the contact as late; otherwise "Contato até DD/MM/AAAA" from the contact deadline. The block SHALL offer no way to record a contact.

#### Scenario: Contact within the deadline

- **WHEN** the high-risk client has the contact deadline 2026-12-14, no contact, and is not late
- **THEN** its entry shows a link "Construtora Exemplo Ltda" to its profile, "Está há 75 dias sem comprar." and "Contato até 14/12/2026"

#### Scenario: Late contact

- **WHEN** the high-risk client has no contact and the API marks the contact as late
- **THEN** its entry shows "Contato atrasado" and no "Contato até"

#### Scenario: Contact already recorded by the manager

- **WHEN** the high-risk client has a contact recorded by Fernanda on 08/12/2026 at 10:30 in Recife, after its calculation
- **THEN** its entry shows "Contato registrado em 08/12/2026 10:30 por Fernanda" and neither "Contato até" nor "Contato atrasado"

#### Scenario: No contact action for the salesperson

- **WHEN** the block lists a high-risk client
- **THEN** the block shows no "Marcar contato"

### Requirement: States of the salesperson's block

While the list loads, the block SHALL show "Carregando clientes em risco…". When the latest calculation has no high-band client, the block SHALL show "Nenhum cliente da sua carteira em risco alto.". When no calculation exists yet, the page SHALL show no block. When the request fails, the block SHALL show "Não foi possível carregar os clientes em risco." with "Tentar de novo", and the client search and list SHALL keep working.

#### Scenario: No high-risk client

- **WHEN** the API returns a calculation with only medium-band clients
- **THEN** the block shows "Nenhum cliente da sua carteira em risco alto."

#### Scenario: Not calculated yet

- **WHEN** the API returns no calculation
- **THEN** the page shows no "Clientes em risco" block and still shows the client list

#### Scenario: The request fails

- **WHEN** the API answers the risk list with an error
- **THEN** the block shows "Não foi possível carregar os clientes em risco." and "Tentar de novo", and the client list is still shown

#### Scenario: Trying again

- **WHEN** the request failed and the salesperson chooses "Tentar de novo" and the API now answers
- **THEN** the block shows the high-risk clients

### Requirement: Salesperson's block at phone width

At 390 px the block SHALL fit the screen width without horizontal scrolling, with the same content, and SHALL pass an automated accessibility check in light and dark themes.

#### Scenario: Phone width

- **WHEN** a VENDEDOR opens `/clientes` at 390 px
- **THEN** the block shows the high-risk clients without horizontal scrolling and the axe check finds no violation
