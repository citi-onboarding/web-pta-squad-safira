## MODIFIED Requirements

### Requirement: High-risk clients on the salesperson's initial page

A signed-in VENDEDOR who opens `/clientes` SHALL see, above the client search, a block with the level 2 heading "Clientes em risco", the text "Clientes da sua carteira com risco alto de deixar de comprar." and the time of the latest calculation as "Calculado em DD/MM/AAAA HH:mm" in Recife time. The block SHALL list only the high-band clients the API returns for the session's portfolio, in the order the API returns them. It SHALL show the first five; with more, a button "Ver mais <n> casos" ("Ver mais 1 caso" for one) SHALL show the others, move the focus to the sixth client, and turn into "Ver menos", which shows the first five again. The block SHALL end with a link "Ver todos os clientes em risco" to `/clientes-em-risco`. The request SHALL carry no `vendedor` and no `segmento`. GERENTE and FINANCEIRO SHALL NOT see the block, and their `/clientes` SHALL NOT ask the API for risks.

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

#### Scenario: More than five high-risk clients

- **WHEN** the API returns seven high-risk clients for the session's portfolio
- **THEN** the block lists the first five in the API's order and shows "Ver mais 2 casos"

#### Scenario: See the other cases

- **WHEN** the salesperson chooses "Ver mais 2 casos"
- **THEN** the block lists the seven clients, the focus is on the sixth client's link, and the button reads "Ver menos", which lists the first five again

#### Scenario: Five or fewer

- **WHEN** the API returns five high-risk clients, or one more than five
- **THEN** five clients show no button, and six show "Ver mais 1 caso"

### Requirement: Content of each client in the salesperson's block

Each listed client SHALL take one line: the company name as a link to its profile, the main reason cut to the line with its full text kept as the element's title, and the contact state with its action. At phone width the line SHALL keep the name and the contact state and leave the reason out; the full reason stays in the profile. It SHALL also show the contact state: "Contato em DD/MM/AAAA: <resultado>" when a contact was recorded at or after the client's calculation (only "Contato em DD/MM/AAAA" for a contact recorded before the DistriLux answer to question 20, which has no result); otherwise "Contato atrasado" in words with an icon when the API marks the contact as late; otherwise "Contato até DD/MM/AAAA" from the contact deadline (2 business days). A client without a contact on the current calculation SHALL offer "Registrar contato", named "Registrar contato com <empresa>", with the same dialog, fields, answers and messages as the page "Clientes em risco" (requirement "Recording the contact attempt"); the salesperson records the contacts of their own portfolio (question 20, 08/12/2026). After the contact is recorded, the entry SHALL show "Contato em DD/MM/AAAA: <resultado>" in place of the deadline, with the focus on it, and the block SHALL show "Contato com <empresa> registrado.".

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

#### Scenario: One line per client

- **WHEN** a VENDEDOR opens `/clientes` on a desktop and the block lists a client with a long reason
- **THEN** the client's name, reason and contact action share one line, and the reason's full text is its title
