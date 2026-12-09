## Purpose

Let the sales manager see every supply contract with the status of its notice deadline, so no contract ends without notice, and review and save a contract read from its PDF.

## ADDED Requirements

### Requirement: Contract list

The portal SHALL offer the GERENTE a "Contratos de fornecimento" page at `/contratos` with the text "Ordenados pela data limite de aviso mais próxima. Data limite = fim da vigência − aviso prévio.". The page SHALL list the contracts in the order the server returns them, in a table with the columns Cliente, Contrato, Fim da vigência, Aviso prévio, Data limite de aviso, and Situação. Cliente SHALL show the company name and the ERP code. Contrato SHALL show the number and, when they apply, the tags "com aditivo", "renov. automática", and "avisa {n} dias antes" (only when the notice lead time is above 30 days). Fim da vigência and Data limite de aviso SHALL read `dd/mm/aaaa`. Aviso prévio SHALL read "{n} dias", or "1 dia". VENDEDOR, FINANCEIRO, and ADMINISTRADOR SHALL see "Você não tem acesso a esta página" at `/contratos`, and the portal SHALL not ask the server for the contracts.

#### Scenario: Manager sees the contracts

- **WHEN** a GERENTE opens `/contratos` and the server returns four contracts
- **THEN** the page shows the title, the text, and one row per contract in the server's order, with the client name and code, the number, the end date, the notice period, the notice deadline, and the status

#### Scenario: Contract tags

- **WHEN** a contract has an amendment, automatic renewal, and a notice lead time of 60 days, and another has none of them and a lead time of 30 days
- **THEN** the first shows "com aditivo", "renov. automática", and "avisa 60 dias antes", and the second shows only its number

#### Scenario: Another role opens the page

- **WHEN** a signed-in VENDEDOR, FINANCEIRO, or ADMINISTRADOR opens `/contratos`
- **THEN** the portal shows "Você não tem acesso a esta página" and does not ask the server for the contracts

### Requirement: Contract deadline status

The Situação of each contract SHALL come from the server's status, never computed by the portal: `EM_DIA` reads "Em dia", `AVISAR` reads "Avisar até {dd/mm/aaaa}" with the notice deadline, `PRAZO_DE_AVISO_VENCIDO` reads "Prazo de aviso vencido", and `VENCIDO` reads "Vencido". Each status SHALL have its own icon and look, with the text always visible, and none SHALL be red. Next to Avisar and Prazo de aviso vencido the row SHALL read "Ao vencer, o cliente fica bloqueado no ERP."; next to Vencido it SHALL read "Contrato vencido: o cliente fica bloqueado no ERP.".

#### Scenario: Each status in its chip

- **WHEN** the list has one contract of each status
- **THEN** they read "Em dia", "Avisar até {data limite}", "Prazo de aviso vencido", and "Vencido", each with its own icon and look and none in red

#### Scenario: Blocking text

- **WHEN** the list has one contract of each status
- **THEN** the Avisar and Prazo de aviso vencido rows read "Ao vencer, o cliente fica bloqueado no ERP.", the Vencido row reads "Contrato vencido: o cliente fica bloqueado no ERP.", and the Em dia row reads neither

#### Scenario: Status from the server

- **WHEN** the server returns a contract as `EM_DIA` whose notice deadline is in five days
- **THEN** the contract reads "Em dia"

### Requirement: Contract status filter

The page SHALL offer a "Situação" filter with "Todas ({total})", "Em dia ({n})", "Avisar ({n})", "Prazo de aviso vencido ({n})", and "Vencido ({n})", with the counts of the server's summary. Choosing a status SHALL show only the contracts of that status, keep the server's order, go back to the first page, and keep the status in the address (`/contratos?situacao=AVISAR`), so reloading or going back keeps it. An address with an unknown status SHALL show every contract.

#### Scenario: Filter by Avisar

- **WHEN** the summary counts 2 contracts to notify and the manager chooses "Avisar (2)"
- **THEN** the address becomes `/contratos?situacao=AVISAR` and the list shows only those 2 contracts

#### Scenario: Filter kept in the address

- **WHEN** the manager opens `/contratos?situacao=VENCIDO`
- **THEN** the filter shows "Vencido" and the list shows only the expired contracts

#### Scenario: Unknown status in the address

- **WHEN** the manager opens `/contratos?situacao=OUTRA`
- **THEN** the filter shows "Todas" and the list shows every contract

### Requirement: Contract list pages, states, and actions

The list SHALL show 25 contracts per page with the portal's pagination and the page in the address (`/contratos?pagina=2`); an invalid page SHALL show the first page and a page past the last SHALL show the last page and move the address to it. After a page change the focus SHALL go to the top of the list, which reads "Página X de Y.". While the contracts load, the page SHALL show "Carregando contratos…". When they cannot load, it SHALL show "Não foi possível carregar os contratos. Tente de novo." with "Tentar de novo". With no contract it SHALL show "Nenhum contrato cadastrado.", and with no contract in the chosen status "Nenhum contrato nesta situação.". The page SHALL show the legend "Situações: Em dia (a data limite ainda está longe) · Avisar até [data] (faltam 30 dias ou menos, ou a antecedência definida no contrato) · Prazo de aviso vencido (data limite passou, vigência não terminou) · Vencido (vigência terminou)." and the action "+ Cadastrar contrato pela triagem", which leads to `/triagem`. On a 390 px screen each contract SHALL show as a card with the same labels and values, without horizontal scrolling.

#### Scenario: Second page

- **WHEN** the server returns 30 contracts and the manager follows "Próxima"
- **THEN** the address becomes `/contratos?pagina=2`, the page shows the last 5 contracts, and the focus is on "Página 2 de 2."

#### Scenario: Loading, error, and retry

- **WHEN** the contracts are loading, then fail, and the manager selects "Tentar de novo" after the server recovers
- **THEN** the page shows "Carregando contratos…", then the error message, then the contracts

#### Scenario: No contract

- **WHEN** the server returns no contract
- **THEN** the page shows "Nenhum contrato cadastrado."

#### Scenario: Register through the triage

- **WHEN** the manager selects "+ Cadastrar contrato pela triagem"
- **THEN** the portal opens `/triagem`

#### Scenario: Phone

- **WHEN** the page is shown at 390 px
- **THEN** each contract is a card with the same labels and values, and the page does not scroll sideways

### Requirement: Contract review form

The portal SHALL offer a contract review form, opened with initial values, with the fields Número do contrato, Cliente, Início da vigência, Fim da vigência, Aviso prévio (dias), Avisar com antecedência de (dias), Renovação automática (Sim or Não), Prazo de pagamento (dias, optional), Volume mínimo mensal (R$, optional), and Tem aditivo (Sim or Não). Dates SHALL read and be typed as `dd/mm/aaaa`, with a keyboard that has the slash on the phone; an initial date that is not `AAAA-MM-DD` SHALL show as it came, for the manager to correct. An excerpt with only spaces SHALL show nothing. Cliente SHALL be searched by company name, ERP code, or CNPJ, as in the client list, showing at most 8 matches and "Mostrando 8 de {n} clientes. Refine a busca para ver mais." when there are more, and SHALL show the chosen client as "{razão social} · {código}". A portfolio already read SHALL stay searchable when a later read fails. A portfolio too large to load SHALL show "A carteira tem mais clientes do que o portal consegue buscar. Avise a equipe de TI." without "Tentar de novo". When the initial values bring the contract excerpt a value came from, the field SHALL show "Do contrato: {excerpt}" below it.

#### Scenario: Initial values

- **WHEN** the form opens with a number, a client, dates, a notice period of 30 days, automatic renewal, and no amendment
- **THEN** each field shows its value, with the dates as `dd/mm/aaaa`

#### Scenario: Excerpt from the contract

- **WHEN** the initial values bring the excerpt "vigência de 12 meses a contar de 15/01/2026" for the start date
- **THEN** the start date shows "Do contrato: vigência de 12 meses a contar de 15/01/2026" below it, and fields without an excerpt show none

#### Scenario: Choosing the client

- **WHEN** the manager types a client's code in Cliente and chooses the match
- **THEN** the field shows "{razão social} · {código}" as the chosen client

#### Scenario: A new read of the portfolio fails

- **WHEN** the portfolio was read, the manager typed a code, and a later read fails
- **THEN** Cliente still shows the matches and no failure message

#### Scenario: Portfolio too large

- **WHEN** the portfolio has more pages than the portal loads
- **THEN** Cliente shows "A carteira tem mais clientes do que o portal consegue buscar. Avise a equipe de TI." and no "Tentar de novo"

### Requirement: Notice lead time

"Avisar com antecedência de (dias)" SHALL start at the initial value, or 30 when there is none, SHALL accept from 30 to 3650 days, and SHALL read "O portal avisa a gerente {n} dias antes da data limite." below it. A value below 30 SHALL show "A antecedência mínima é de 30 dias." and nothing SHALL be sent.

#### Scenario: Default lead time

- **WHEN** the form opens without a lead time
- **THEN** the field shows 30 and reads "O portal avisa a gerente 30 dias antes da data limite."

#### Scenario: Lead time below the minimum

- **WHEN** the manager types 29 and saves
- **THEN** the field shows "A antecedência mínima é de 30 dias." and nothing is sent

#### Scenario: Longer lead time

- **WHEN** the manager types 60 and saves a valid contract
- **THEN** the server receives `antecedenciaAvisoDias` 60

### Requirement: Notice deadline preview

The form SHALL show "Data limite de aviso calculada: {dd/mm/aaaa}" with the end date minus the notice period in calendar days (RN-11), updated while the manager edits, followed by "Renovação automática: último dia para avisar que não quer renovar." when automatic renewal is Sim, or "Fim da vigência − aviso prévio." when it is Não. While the end date or the notice period is missing or invalid, it SHALL read "Data limite de aviso calculada: preencha o fim da vigência e o aviso prévio.". The preview SHALL never be sent: the server computes and stores the notice deadline (RN-19).

#### Scenario: Preview without automatic renewal

- **WHEN** the end date is 14/01/2027, the notice period is 30 days, and automatic renewal is Não
- **THEN** the form reads "Data limite de aviso calculada: 15/12/2026" and "Fim da vigência − aviso prévio."

#### Scenario: Preview with automatic renewal

- **WHEN** the end date is 14/01/2027, the notice period is 60 days, and automatic renewal is Sim
- **THEN** the form reads "Data limite de aviso calculada: 15/11/2026" and "Renovação automática: último dia para avisar que não quer renovar."

#### Scenario: Preview follows the edit

- **WHEN** the manager changes the notice period from 30 to 45 days
- **THEN** the preview changes to the end date minus 45 days without saving

#### Scenario: Incomplete preview

- **WHEN** the end date is empty
- **THEN** the form reads "Data limite de aviso calculada: preencha o fim da vigência e o aviso prévio."

### Requirement: Contract form checks

Before sending, the form SHALL require the number ("Informe o número do contrato."), a client ("Escolha o cliente."), valid start and end dates from the year 1 on ("Informe a data no formato dd/mm/aaaa."), an end date on or after the start date ("O fim da vigência não pode ser antes do início."), a notice deadline on or after 01/01/0001 ("Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1." on Fim da vigência), and a notice period from 0 to 3650 days ("Informe o aviso prévio em dias, de 0 a 3650."). The payment term, when filled, SHALL be a whole number of days ("Informe o prazo em dias ou deixe em branco."), and the minimum monthly volume, when filled, SHALL be an amount in reais such as 1.234,56 ("Informe o valor em reais, como 1.234,56, ou deixe em branco."). A form with any of these messages SHALL send nothing.

#### Scenario: Missing fields

- **WHEN** the manager saves with the number, the client, and the dates empty
- **THEN** each field shows its message and nothing is sent

#### Scenario: End before start

- **WHEN** the start date is 15/01/2026 and the end date is 14/01/2026
- **THEN** the end date shows "O fim da vigência não pode ser antes do início." and nothing is sent

#### Scenario: Notice deadline before the year 1

- **WHEN** the end date is 05/01/0001 and the notice period is 10 days
- **THEN** the end date shows "Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1." and nothing is sent

### Requirement: Saving a contract

"Confirmar e salvar contrato" SHALL send the contract to the server with the number, the client, the dates as `AAAA-MM-DD`, the notice period, the notice lead time, automatic renewal, amendment, and the PDF file name and document id of the initial values. The minimum monthly volume SHALL be sent in cents. An empty payment term or minimum monthly volume SHALL be left out of the request, and the request SHALL never carry the notice deadline. While saving, the action SHALL show it is in progress. After the server saves the contract, the portal SHALL show the contract list with the saved contract and the notice deadline the server computed. The contract list and the dashboard's contract notices SHALL read `GET /contratos` through one shared module, under one query key, so a saved contract reaches both. The list SHALL accept `avisoTratadoEm` as null or as a time.

#### Scenario: Contract saved

- **WHEN** the manager saves a valid contract with a minimum monthly volume of 12.500,00 and no payment term
- **THEN** the server receives `volumeMinimoCentavos` 1250000, no `prazoPagamentoDias`, no `dataLimiteAviso`, and the file name and document id of the initial values, and the portal shows the contract list with the new contract

#### Scenario: A notice already handled

- **WHEN** the server lists a contract with `avisoTratadoEm` "2026-12-09T13:00:00.000Z"
- **THEN** the list reads it instead of failing

#### Scenario: One read for the list and the notices

- **WHEN** the contract list and the dashboard's notices read the contracts
- **THEN** both use the query key `["contracts", "list"]`

#### Scenario: Notice deadline from the server

- **WHEN** the server answers the saved contract with a notice deadline different from the preview
- **THEN** the list shows the server's notice deadline

### Requirement: Contract save errors

The portal SHALL choose the message of a refused save by the server's `codigo`, never by its text: `CONTRATO_JA_CADASTRADO` shows "Já existe um contrato com este número." on Número do contrato; `CLIENTE_NAO_ENCONTRADO` shows "O cliente escolhido não foi encontrado. Escolha o cliente de novo." in a banner, clears the chosen client, marks Cliente with "Escolha o cliente.", and reads the portfolio again; `DOCUMENTO_NAO_ENCONTRADO` shows "O PDF deste contrato não foi encontrado. Envie o contrato de novo pela triagem." in a banner. A refusal with status 400 that names the end date or the notice period (the server reports a notice deadline before the year 1 on `avisoPrevioDias`) SHALL show "Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1." on Fim da vigência. Any other failure SHALL show "Não foi possível salvar o contrato. Tente de novo." in a banner. The form SHALL stay open with what was typed.

#### Scenario: Each code shows its message

- **WHEN** the server refuses the save with each of the three codes
- **THEN** the form shows the message of that code in its place and keeps the typed values

#### Scenario: Invalid end date from the server

- **WHEN** the server answers 400 with an error on `fim` or on `avisoPrevioDias`
- **THEN** Fim da vigência shows "Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1."

#### Scenario: Client not found reads the portfolio again

- **WHEN** the server answers 422 `CLIENTE_NAO_ENCONTRADO`
- **THEN** the portal reads the client portfolio again

#### Scenario: Unexpected failure

- **WHEN** the server fails with status 500
- **THEN** the form shows "Não foi possível salvar o contrato. Tente de novo." and stays open

### Requirement: Discarding a review

"Descartar" SHALL first ask on the screen "Descartar este contrato?" with "O que foi conferido não será salvo.", "Descartar", and "Voltar à conferência". "Descartar" SHALL show the contract list without sending anything; "Voltar à conferência" SHALL return to the form with what was typed.

#### Scenario: Discard confirmed

- **WHEN** the manager selects "Descartar" and confirms with "Descartar"
- **THEN** the portal shows the contract list and nothing was sent

#### Scenario: Back to the review

- **WHEN** the manager selects "Descartar" and then "Voltar à conferência"
- **THEN** the form shows the values typed before, and nothing was sent
