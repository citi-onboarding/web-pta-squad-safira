## ADDED Requirements

### Requirement: Only the sales manager opens the screen

The menu of the sales manager SHALL have "Substituições". Other roles MUST NOT see the entry and MUST get the access denied page at `/substituicoes`.

#### Scenario: Sales manager

- **WHEN** the sales manager uses the menu
- **THEN** "Substituições" opens the screen

#### Scenario: Other roles

- **WHEN** a salesperson, finance user, or administrator opens `/substituicoes`
- **THEN** access is denied and no substitution is requested

### Requirement: List current and future substitutions

The screen SHALL show each substitution with the covered salesperson, the substitute, the period as dd/mm/aaaa, and "Em vigor", "Agendada", or "Sem efeito", in the order the API returns, 25 per page with the page in the address (`?pagina=`). It SHALL have loading, empty, and error states.

#### Scenario: Listed substitutions

- **WHEN** the API returns one substitution in force and one scheduled
- **THEN** both rows show their names, period, and situation

#### Scenario: Substitution without effect

- **WHEN** the API returns a substitution with `situacao` `SEM_EFEITO` and a `motivoSemEfeito`
- **THEN** the row shows "Sem efeito" and, beside it, the reason: "Vendedor inativo" (`VENDEDOR_INATIVO`), "Vendedor sem código" (`VENDEDOR_SEM_CODIGO`), "Vendedor não é mais vendedor" (`VENDEDOR_NAO_E_VENDEDOR`), "Substituto inativo" (`SUBSTITUTO_INATIVO`), or "Substituto não é mais vendedor" (`SUBSTITUTO_NAO_E_VENDEDOR`)
- **AND** "Encerrar" stays available

#### Scenario: Empty, loading, and failure

- **WHEN** there is no substitution, the list is still loading, or it fails
- **THEN** the screen says so, and a failure offers to try again

#### Scenario: More than one page

- **WHEN** there are 26 substitutions
- **THEN** the first page shows 25, the second shows the last one, and a page past the last shows the last page and moves the address there

### Requirement: Name a substitute

"Indicar substituto" SHALL open a form with the covered salesperson, the substitute, the first day, and the last day. The salespeople SHALL come from the API. All four MUST be filled before anything is sent. After success the list SHALL be read again.

#### Scenario: Successful creation

- **WHEN** the manager fills the four fields and sends
- **THEN** exactly `vendedorId`, `substitutoId`, `inicio`, and `fim` are sent, the form closes, and the list shows the new substitution

#### Scenario: Missing field

- **WHEN** a field is empty
- **THEN** a message appears under it and nothing is sent

#### Scenario: Salespeople unavailable

- **WHEN** the salespeople cannot be loaded
- **THEN** the form says so, offers to try again, and cannot be sent

### Requirement: Explain a refused substitution next to the field

Each refusal SHALL be recognized by its `codigo` and explained in Portuguese next to a field; the API `detail` MUST NOT be shown.

#### Scenario: Invalid salesperson

- **WHEN** the API answers 422 `VENDEDOR_INVALIDO`
- **THEN** both salesperson fields show a message and the salespeople are read again

#### Scenario: Same salesperson

- **WHEN** the API answers 422 `MESMO_VENDEDOR`
- **THEN** the substitute field says the substitute must be another person

#### Scenario: Invalid period

- **WHEN** the API answers 422 `PERIODO_INVALIDO`
- **THEN** the last day field explains it when the last day is before the first, and otherwise the first day field says it cannot be before today

#### Scenario: Overlapping period

- **WHEN** the API answers 409 `SUBSTITUICAO_SOBREPOSTA`
- **THEN** the first day field says the salesperson already has a substitution in the period

#### Scenario: Other failure

- **WHEN** the request fails for another reason
- **THEN** the form keeps its values, shows a general message, and the list is read again

### Requirement: End a substitution

"Encerrar" SHALL ask for confirmation on the screen before anything is sent.

#### Scenario: Confirmed

- **WHEN** the manager confirms
- **THEN** the substitution is ended and leaves the list

#### Scenario: Cancelled

- **WHEN** the manager cancels
- **THEN** nothing is sent

#### Scenario: Already ended

- **WHEN** the API answers 409 `SUBSTITUICAO_ENCERRADA`
- **THEN** the screen says it was already ended and reads the list again

#### Scenario: Other failure

- **WHEN** ending fails for another reason
- **THEN** the screen says so and the confirmation stays available

### Requirement: Tell the substitute what they cover

For each entry of `substituicoesEmVigor`, the client list SHALL show "Você está cobrindo a carteira de {nome} até {dd/mm/aaaa}.", also right after signing in.

#### Scenario: Covering one salesperson

- **WHEN** a substitute opens their initial page
- **THEN** the notice shows the name and the last day

#### Scenario: Right after signing in

- **WHEN** a substitute signs in
- **THEN** the notice is shown without reloading the page

#### Scenario: Covering nobody

- **WHEN** the list is empty or the user is not covering anyone
- **THEN** no notice and no label appear

### Requirement: Mark the covered portfolio

Every client or order whose salesperson code is one the user covers today SHALL show "Carteira de {nome}": in the client list, the client profile, the clients at risk (list and the block on the client list), the order list, the order page, and the order assembly screen. Others MUST NOT.

#### Scenario: Covered and own clients

- **WHEN** the substitute sees a covered client and an own client
- **THEN** only the covered one is marked

#### Scenario: Covered orders

- **WHEN** the substitute sees an order of a covered client
- **THEN** it is marked in the list, on the order page, and on the assembly screen

#### Scenario: Clients at risk

- **WHEN** a covered client is at risk
- **THEN** it is marked in the list of clients at risk and in the block on the client list

### Requirement: Describe the substitute's list truthfully

While covering, the client list MUST NOT say it shows only the own portfolio.

#### Scenario: Scope line while covering

- **WHEN** a substitute opens the client list
- **THEN** the line says it shows their portfolio and the covered ones, with the count
