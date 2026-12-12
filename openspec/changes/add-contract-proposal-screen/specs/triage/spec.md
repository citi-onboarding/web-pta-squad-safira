## ADDED Requirements

### Requirement: Contract proposal

A `CONTRATO` triage SHALL show, under "Proposta do agente: cadastrar o contrato {número}", the agent's contract proposal when the server sends one:

- a summary line, as in the prototype: the client's name (or "Cliente não identificado"), "vigência de {início} a {fim}" as dd/mm/aaaa, "aviso prévio de {N} dias", and "renovação automática" when the contract renews, joined by " · ";

- each registry alert of the proposal (`CONTRATO_JA_CADASTRADO`, `CONTRATO_LIDO_JA_TERMINOU`, `PRAZO_DE_PAGAMENTO_A_CONFERIR`) as an alert with the server's `detalhe`, in the server's order;
- when the contract has an addendum, "Este contrato tem termo aditivo. Valem a vigência e as condições do aditivo mais recente.";
- when the end was computed from a term in months, "O fim da vigência foi calculado pela duração em meses. Confira no contrato.".

The portal SHALL read the proposal with the server's exact shape; a proposal in another shape SHALL fail the read. A `CONTRATO` triage without a proposal SHALL show only the title and, for a VENDEDOR, "Quem cadastra contratos é a gerente comercial.".

#### Scenario: Proposal summary

- **WHEN** the proposal is for "CT-2026-014", client "Construtora Escarpa S.A.", from 2026-01-15 to 2027-01-14, 30 days of notice, with automatic renewal
- **THEN** the title reads "Proposta do agente: cadastrar o contrato CT-2026-014" and the summary reads "Construtora Escarpa S.A. · vigência de 15/01/2026 a 14/01/2027 · aviso prévio de 30 dias · renovação automática"

#### Scenario: Registry alerts

- **WHEN** the proposal carries `CONTRATO_JA_CADASTRADO` with "Já existe um contrato com o número CT-2026-014." and `PRAZO_DE_PAGAMENTO_A_CONFERIR`
- **THEN** both texts are shown as alerts, in that order

#### Scenario: Addendum and computed end

- **WHEN** the proposal has `temAditivo` true and `fimCalculadoPelaVigencia` true
- **THEN** the addendum note and the computed end note are shown

#### Scenario: Plain proposal

- **WHEN** the proposal has no alert, no addendum, and a printed end
- **THEN** no alert and no note is shown

#### Scenario: Proposal in another shape

- **WHEN** the server sends a proposal with an unknown field
- **THEN** the result is not shown and the page offers to try again

### Requirement: Check and register the proposed contract

For a GERENTE and a `CONTRATO` triage waiting for confirmation with a proposal, the page SHALL offer "Conferir o cadastro". Choosing it SHALL open, beside the PDF, the contract review form filled with the proposal: number, client, start, end, notice period, lead time, renewal, payment term, minimum volume, addendum, the file name, and, per field, the excerpt it came from. Saving SHALL send the triage's document with the contract and SHALL make the portal read the triage again, so it shows as confirmed when the GERENTE comes back to it. "Descartar" in that form SHALL close it after its confirmation, keep the triage waiting, and return the focus to "Conferir o cadastro". While the form is open, the triage's own "Descartar" SHALL NOT be shown.

A VENDEDOR, a triage that is not waiting for confirmation, or a triage without a proposal SHALL NOT offer "Conferir o cadastro".

#### Scenario: Manager opens the filled form

- **WHEN** a GERENTE opens a waiting `CONTRATO` triage for "CT-2026-014" and chooses "Conferir o cadastro"
- **THEN** the form shows number "CT-2026-014", the proposal's client, start "15/01/2026", end "14/01/2027", notice period 30, and under the end "Do contrato: vigência de 12 meses a partir da assinatura"

#### Scenario: Save with the document

- **WHEN** the GERENTE saves the filled form
- **THEN** the portal sends `POST /contratos` with the triage's id as `documentoId` and the triage's file name as `arquivo`, and opens the contracts page

#### Scenario: Back to the triage after saving

- **WHEN** the GERENTE saves the contract and opens the same triage again within a minute
- **THEN** the page reads the triage again and shows "Este documento já virou um contrato." without "Conferir o cadastro"

#### Scenario: Close the form

- **WHEN** the GERENTE chooses "Descartar" in the form and confirms
- **THEN** the form closes, nothing is sent, "Conferir o cadastro" has the focus, and the triage's "Descartar" is shown again

#### Scenario: Salesperson

- **WHEN** a VENDEDOR opens a waiting `CONTRATO` triage with a proposal
- **THEN** the page shows "Quem cadastra contratos é a gerente comercial." and no "Conferir o cadastro"

#### Scenario: Not waiting

- **WHEN** the `CONTRATO` triage is `DESCARTADO` or `CONFIRMADO`
- **THEN** no "Conferir o cadastro" is offered

### Requirement: Confirmed contract triage

A `CONTRATO` triage in `CONFIRMADO` SHALL show "Este documento já virou um contrato." with a link "Ver contratos" to the contracts page, instead of the order text.

#### Scenario: Contract already registered from the document

- **WHEN** the GERENTE opens a `CONFIRMADO` `CONTRATO` triage
- **THEN** the page shows "Este documento já virou um contrato." and "Ver contratos", and not "Este documento já virou um pedido."
