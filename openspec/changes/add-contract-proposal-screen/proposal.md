## Why

The sales manager registers supply contracts by searching the whole PDF for the dates, the notice period, and the conditions (US-020). IA-04 (S3T16) reads them in the triage: the backend change `add-contract-proposal` returns the proposal in `TriageResult.contrato`, with the excerpts and three registry alerts, and confirms the document when the reviewed contract is saved with its `documentoId`. The portal still reads `contrato` as an opaque object and only says "Proposta do agente: cadastrar o contrato", so the manager has no way to check the proposal and register it from the triage. The contract review form (S3T09) already exists and waits for these values.

## What Changes

- **Contract proposal in the triage result.** The triage reads `contrato` with a strict schema copied from the backend `TriageContract`. A `CONTRATO` triage shows, under "Proposta do agente: cadastrar o contrato {número}", a summary line (client, term as dd/mm/aaaa, notice period, renewal) and:
  - the registry alerts (`CONTRATO_JA_CADASTRADO`, `CONTRATO_LIDO_JA_TERMINOU`, `PRAZO_DE_PAGAMENTO_A_CONFERIR`) with the server's text;
  - the addendum note when `temAditivo` is true, and a note when the end was computed from a term in months.
- **"Conferir o cadastro".** For a GERENTE and a triage waiting for confirmation, the action opens the contract review form beside the PDF, filled with the proposal, the excerpts, the file name, and the triage's document. Saving registers the contract and confirms the document; "Descartar" in the form only closes the form.
- **Save refusals of the document:** `DOCUMENTO_JA_CONFIRMADO` (409) and `DOCUMENTO_INVALIDO` (422) get their own messages.
- **A confirmed contract triage** says "Este documento já virou um contrato." with a link to the contracts, instead of the order text.

### Scope

- **Included:** the proposal section, the alerts and notes, "Conferir o cadastro" with the filled form, the two new save refusals, and the confirmed-contract banner.
- **Out of scope:** the backend (change `add-contract-proposal`); notices and "Marcar como tratado" (E03); editing a saved contract and forwarding the document (E06); the app.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `triage`: a `CONTRATO` triage shows the agent's contract proposal, its alerts and notes, and lets the GERENTE check and register it.
- `contracts`: the contract review form refuses a document that was already confirmed or can no longer become a contract, and can be closed without leaving the page it was opened from.

## Impact

- **Business:** the manager registers a contract from its PDF in one review instead of searching the document; closes US-020 on the portal.
- **API contract:** reads `TriageResult.contrato` (`TriageContract`) strictly and sends `documentoId` on `POST /contratos`. Both were published by the backend change `add-contract-proposal` (branch `feat/contractProposal`, with the behavior in backend PR #75). Until the backend sends the proposal, `contrato` is `null` and the screen stays as it is.
- **Security:** registering stays with the GERENTE; the server checks the role and the document again. The VENDEDOR keeps seeing "Quem cadastra contratos é a gerente comercial." No new data beyond what the PDF shows.
- **Documentation:** this change and `docs/changes/add-contract-proposal-screen.md`. ADR-003 (shared API data) and the feature boundary already cover the composition in `src/app`; no new ADR is expected.
