## MODIFIED Requirements

### Requirement: Contract notices

For a GERENTE the page SHALL show, above the tabs, "{n} aviso(s) pedem ação" with the notices of `GET /avisos`, where {n} counts the contracts and the orders together. Without notices the box SHALL NOT be shown. A FINANCEIRO SHALL NOT see the box and the page SHALL NOT ask for the notices.

Each contract SHALL show its client, then "Contrato {número} · Avisar até {data limite do aviso}" or "Contrato {número} · Prazo de aviso vencido em {data limite do aviso}", so the date appears once, the text "Ao vencer, o cliente fica bloqueado no ERP.", and the action "Marcar como tratado". Choosing it SHALL ask, in the same place, "Marcar o aviso do contrato {número} como tratado?" with "Confirmar" and "Cancelar"; "Cancelar" SHALL close the question, send nothing, clear a failure message, and return the focus to that contract's "Marcar como tratado". "Confirmar" SHALL ask the server to mark the notice, show that it is in progress, and then read the notices and the contract list again, so the contract leaves the box and the contract list shows who handled it.

When the server refuses, the portal SHALL choose the message by `codigo`, never by its text: `AVISO_JA_TRATADO` shows "Este aviso já foi tratado." and `CONTRATO_SEM_AVISO` shows "Este contrato não tem mais aviso para tratar.", and both read the notices again, keeping the message visible even when no notice is left; any other failure shows "Não foi possível marcar o aviso como tratado. Tente de novo." and keeps the contract in the box.

Each order SHALL show the status chip of `AGUARDANDO_FINANCEIRO` with the text "Aguardando financeiro há mais de 1 dia útil", the client, "Vendedor: {nome}", the total as R$ 1.234,56, and "Abrir", which leads to the order's page.

So that a screen reader tells the notices apart, "Marcar como tratado" SHALL be read as "Marcar como tratado o aviso do contrato {número}" and "Abrir" as "Abrir o pedido {número}".

#### Scenario: Manager with contract and order notices

- **WHEN** a GERENTE opens the dashboard and the server lists two contracts and one order
- **THEN** the box shows "3 avisos pedem ação" with both contracts, each with its status and date once, the blocking text, and "Marcar como tratado", and the order with its chip, client, salesperson, total, and "Abrir"

#### Scenario: Mark a notice as handled

- **WHEN** the GERENTE chooses "Marcar como tratado" on a contract and then "Confirmar"
- **THEN** the portal asks the server to mark that contract's notice, and the contract is no longer in the box once the server answers

#### Scenario: Cancel the confirmation

- **WHEN** the GERENTE chooses "Marcar como tratado" and then "Cancelar"
- **THEN** the question closes, the contract stays in the box, and nothing is sent

#### Scenario: Notice already handled by someone else

- **WHEN** the server refuses with `AVISO_JA_TRATADO`
- **THEN** the box shows "Este aviso já foi tratado." and reads the notices again

#### Scenario: The last notice was already handled

- **WHEN** the server refuses with `AVISO_JA_TRATADO` and the notices read again are empty
- **THEN** "Este aviso já foi tratado." stays visible

#### Scenario: Focus after Cancelar

- **WHEN** the GERENTE chooses "Cancelar" after a failure
- **THEN** the failure message is gone and the focus is on that contract's "Marcar como tratado"

#### Scenario: Contract without a notice

- **WHEN** the server refuses with `CONTRATO_SEM_AVISO`
- **THEN** the box shows "Este contrato não tem mais aviso para tratar." and reads the notices again

#### Scenario: Unexpected failure

- **WHEN** the server answers any other error
- **THEN** the box shows "Não foi possível marcar o aviso como tratado. Tente de novo." and the contract stays in the box

#### Scenario: Actions read with their notice

- **WHEN** a screen reader reads the actions of contract CT-2026-014 and order 1042
- **THEN** it reads "Marcar como tratado o aviso do contrato CT-2026-014" and "Abrir o pedido 1042"

#### Scenario: Open an order

- **WHEN** the GERENTE chooses "Abrir" on an order notice
- **THEN** the portal shows that order's page

#### Scenario: No notices

- **WHEN** the server lists no contract and no order
- **THEN** no notice box is shown

#### Scenario: Finance

- **WHEN** a FINANCEIRO opens the dashboard
- **THEN** no notice box is shown and the notices are not requested
