## ADDED Requirements

### Requirement: Expired contract warning on the order

When an order in `RASCUNHO`, `BLOQUEADO_POR_CREDITO`, or `ERRO_DE_ENVIO` has `cliente.contratoVencidoEm` filled, the order screen and the order page SHALL show "Contrato do cliente vencido em <dd/mm/aaaa>. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial." with that date. In any other status, or when the field is `null`, neither SHALL show it. The portal MUST NOT compare the date with the browser's clock. The warning MUST NOT stop the person from adding, changing, removing, or saving items.

#### Scenario: Order screen of a client with an expired contract

- **WHEN** the order screen opens a `RASCUNHO` whose `cliente.contratoVencidoEm` is `2026-12-09`
- **THEN** it shows "Contrato do cliente vencido em 09/12/2026. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial.", and changing a quantity still saves the draft

#### Scenario: Order page by status

- **WHEN** the person opens `/pedidos/<id>` of an order in `RASCUNHO`, `BLOQUEADO_POR_CREDITO`, or `ERRO_DE_ENVIO` with an expired contract
- **THEN** the page shows the contract warning

#### Scenario: Order with no send ahead

- **WHEN** the person opens `/pedidos/<id>` of an order in `ENVIANDO`, `ENVIADO_AO_ERP`, `AGUARDANDO_FINANCEIRO`, `APROVADO`, or `RECUSADO` with `cliente.contratoVencidoEm` filled
- **THEN** the page shows no contract warning

#### Scenario: Client without an expired contract

- **WHEN** the order's `cliente.contratoVencidoEm` is `null`
- **THEN** neither the order screen nor the order page shows a contract warning, and sending works as before

### Requirement: Sending disabled by an expired contract

While the order's `cliente.contratoVencidoEm` is filled, the order screen SHALL disable "Enviar ao ERP" and the phone bar's "Enviar", and SHALL show "O pedido não pode ser enviado até a renovação do contrato." as visible text next to "Enviar ao ERP". This reason SHALL take precedence over the reasons about the items and the save, and MUST NOT replace "Enviando ao ERP…" or the reason of an order in `ERRO_DE_ENVIO`. While the contract reason is the one shown, the phone bar SHALL also show "Contrato vencido: envio bloqueado." and its "Enviar" SHALL be described by that text. "Salvar rascunho e sair" SHALL work as before. "Tentar de novo" of an order in `ERRO_DE_ENVIO` SHALL stay enabled, because the API reconciles with the ERP before it checks the contract.

#### Scenario: Send disabled with the reason

- **WHEN** the order screen shows a `RASCUNHO` with saved items and an expired contract
- **THEN** "Enviar ao ERP" and the phone bar's "Enviar" are disabled, "O pedido não pode ser enviado até a renovação do contrato." is shown next to "Enviar ao ERP", the phone bar says "Contrato vencido: envio bloqueado.", and "Salvar rascunho e sair" is enabled

#### Scenario: Reason takes precedence over an empty order

- **WHEN** the order has no items and an expired contract
- **THEN** the reason shown is the contract one, not "Adicione pelo menos um item para enviar."

#### Scenario: Renewed contract

- **WHEN** the same order is read again after the renewal, with `cliente.contratoVencidoEm` `null`
- **THEN** "Enviar ao ERP" is enabled and sends the order

#### Scenario: Retry stays available after a send error

- **WHEN** the order is in `ERRO_DE_ENVIO` with an expired contract
- **THEN** the screen shows the contract warning and "Tentar de novo" is enabled

### Requirement: Submission refused by an expired contract

When the API refuses a submission with `422` and `codigo` `CONTRATO_VENCIDO`, the portal SHALL show the contract warning with the `contratoVencidoEm` of the refusal and SHALL read the order again, taking the status from that read and never from the code. The warning MUST appear only once, also when the order read again carries the date. The portal MUST NOT show the refusal's `detail` or an insufficient credit message. When the order read again is still in `ERRO_DE_ENVIO` (the reconciliation was inconclusive), the screen SHALL show the contract warning followed by the send error message with "Tentar de novo" enabled.

#### Scenario: Contract expired while the screen was open

- **WHEN** the person presses "Enviar ao ERP", the API refuses with `CONTRATO_VENCIDO` and `contratoVencidoEm` `2026-12-09`, and reading the order again returns it in `RASCUNHO` with that date
- **THEN** the screen shows the contract warning with "09/12/2026" exactly once, "Enviar ao ERP" is disabled, and no credit message appears

#### Scenario: Order cannot be read again

- **WHEN** the API refuses with `CONTRATO_VENCIDO` and reading the order again fails
- **THEN** the screen shows the contract warning with the date of the refusal

#### Scenario: Refusal after an inconclusive reconciliation

- **WHEN** a retry is refused with `CONTRATO_VENCIDO` and the order read again is still in `ERRO_DE_ENVIO`
- **THEN** the screen shows the contract warning once, followed by the send error message with "Tentar de novo" enabled
