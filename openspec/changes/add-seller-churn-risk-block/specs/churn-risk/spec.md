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

Each listed client SHALL show the company name as a link to its profile and the main reason. It SHALL also show the contact state: "Contato em DD/MM/AAAA: <resultado>" when a contact was recorded at or after the client's calculation (only "Contato em DD/MM/AAAA" for a contact recorded before the DistriLux answer to question 20, which has no result); otherwise "Contato atrasado" in words with an icon when the API marks the contact as late; otherwise "Contato até DD/MM/AAAA" from the contact deadline (2 business days). A client without a contact on the current calculation SHALL offer "Registrar contato", named "Registrar contato com <empresa>", with the same dialog, fields, answers and messages as the page "Clientes em risco" (requirement "Recording the contact attempt"); the salesperson records the contacts of their own portfolio (question 20, 08/12/2026). After the contact is recorded, the entry SHALL show "Contato em DD/MM/AAAA: <resultado>" in place of the deadline, with the focus on it, and the block SHALL show "Contato com <empresa> registrado.".

#### Scenario: Contact within the deadline

- **WHEN** the high-risk client has the contact deadline 2026-12-09, no contact, and is not late
- **THEN** its entry shows a link "Construtora Exemplo Ltda" to its profile, "Está há 75 dias sem comprar.", "Contato até 09/12/2026" and "Registrar contato com Construtora Exemplo Ltda"

#### Scenario: Late contact

- **WHEN** the high-risk client has no contact and the API marks the contact as late
- **THEN** its entry shows "Contato atrasado" and no "Contato até"

#### Scenario: Contact already recorded

- **WHEN** the high-risk client has a contact recorded on 08/12/2026 at 10:30 in Recife, after its calculation, with the result `SEM_RESPOSTA`
- **THEN** its entry shows "Contato em 08/12/2026: Não atendeu", neither "Contato até" nor "Contato atrasado", and no "Registrar contato"

#### Scenario: Salesperson records the contact

- **WHEN** the salesperson chooses "Registrar contato com Construtora Exemplo Ltda", chooses "Cliente perdido", types "Fechou com outro distribuidor." and confirms
- **THEN** the API receives `{ "resultado": "CLIENTE_PERDIDO", "proximaAcao": "Fechou com outro distribuidor." }` for that risk, and the entry shows "Contato em 08/12/2026: Cliente perdido" in place of the deadline

#### Scenario: Contact refused by the API

- **WHEN** the API answers 409 `CONTATO_JA_REGISTRADO`
- **THEN** the block shows "O contato deste cliente já foi registrado." and reads the list again

### Requirement: States of the salesperson's block

While the list loads, the block SHALL show "Carregando clientes em risco…". When the latest calculation has no high-band client, or no calculation exists yet, the page SHALL show no block; the only exception is a message about a contact refused in the block, which keeps the block, with the message, until the person leaves the page. When the request fails, the block SHALL show "Não foi possível carregar os clientes em risco." with "Tentar de novo", and the client search and list SHALL keep working.

#### Scenario: No high-risk client

- **WHEN** the API returns a calculation with only medium-band clients
- **THEN** the page shows no "Clientes em risco" block and still shows the client list

#### Scenario: Refused contact of the last high-risk client

- **WHEN** the salesperson records the contact of the only high-risk client, the API answers 409 `RISCO_DESATUALIZADO`, and the list read again has no high-band client
- **THEN** the block stays with "O risco foi recalculado. Atualize a lista." and lists no client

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
