## ADDED Requirements

### Requirement: Save refusals of the source document

When the contract review form saves a contract with its document and the server refuses the document, the portal SHALL choose the message by `codigo`, never by its text, show it above the form, and keep the values:

- `DOCUMENTO_JA_CONFIRMADO` shows "Este documento já foi cadastrado como contrato.";
- `DOCUMENTO_INVALIDO` shows "Este documento não pode mais virar contrato. Abra a triagem de novo.".

#### Scenario: Document already confirmed

- **WHEN** the server answers 409 with `codigo` `DOCUMENTO_JA_CONFIRMADO`
- **THEN** the form shows "Este documento já foi cadastrado como contrato." and keeps the values

#### Scenario: Document no longer valid

- **WHEN** the server answers 422 with `codigo` `DOCUMENTO_INVALIDO`
- **THEN** the form shows "Este documento não pode mais virar contrato. Abra a triagem de novo." and keeps the values

### Requirement: Discard where the review was opened

When the place that opened the contract review form handles its discard, "Descartar" SHALL, after its confirmation, hand the discard back to it instead of opening the contracts page. Otherwise it SHALL keep opening the contracts page.

#### Scenario: Opened by another page

- **WHEN** the page that opened the form handles the discard and the GERENTE confirms "Descartar"
- **THEN** that page is told and the contracts page is not opened

#### Scenario: Opened alone

- **WHEN** no page handles the discard and the GERENTE confirms "Descartar"
- **THEN** the contracts page opens, as before

### Requirement: Tell the opening page about the save

When the place that opened the contract review form wants to know about the save, the form SHALL tell it once the server accepts the contract, before opening the contracts page.

#### Scenario: Saved from another page

- **WHEN** the page that opened the form listens for the save and the server accepts the contract
- **THEN** that page is told once and the contracts page opens
