## Why

Two of the six current DistriLux contracts passed their notice deadline without anyone noticing, and a contract that ends without notice blocks the client in the ERP. The sales manager needs one list of contracts with the deadline status of each, and a form to review and save a contract read from its PDF (US-020, US-021, RN-11). The API is ready on the back end `develop` (BACK-11, S3T01, with the per-contract notice lead time of PR #62).

## What Changes

- New page "Contratos de fornecimento" at `/contratos`, only for GERENTE, listed as "Contratos e avisos" right after "Painel do comercial" in the manager's menu, as in the prototype ("Clientes em risco" from PR #33 goes between them when it reaches `develop`).
- The list shows each contract with its client, tags ("com aditivo", "renov. automática", "avisa {n} dias antes"), end date, notice period, notice deadline, and the deadline status the API returns, in the API's order. Avisar and Prazo de aviso vencido carry "Ao vencer, o cliente fica bloqueado no ERP."; Vencido carries "Contrato vencido: o cliente fica bloqueado no ERP.".
- A status filter with the summary counts ("Avisar (2)"), kept in the address; pages of 25 in the browser; cards at 390 px; loading, error with retry, and empty states; a legend of the statuses; "+ Cadastrar contrato pela triagem" leading to `/triagem`.
- Four new contract status chips in the shared status chip, drawn with blues only and an icon, never red.
- A contract review form, delivered as a component that receives its initial values: number, client (searched by name, code, or CNPJ), start and end dates (`dd/mm/aaaa`), notice period, notice lead time (from 30 days), automatic renewal, payment term, minimum monthly volume, and amendment; the contract excerpt under each field when the initial values bring one; a live preview of the notice deadline; save with `POST /contratos`; errors by `codigo`; discard with an on-screen confirmation.
- The client portfolio load and the client search move from the `customers` feature to `src/shared`, so the contract form can reuse them without one feature importing another. The client list behaves as before.
- MSW keeps its default `GET /contratos` handler and gains a default `POST /contratos`.

Out of scope: a contract detail page and editing a saved contract (no story asks for them); "Tratado em {data} por {nome}" and "Marcar como tratado" (E03); opening the form from the triage (`/contratos/novo?documento=<id>`) and filling it with what the agent read, including the "Do contrato" excerpts (IA-04).

## Capabilities

### New Capabilities

- `contracts`: the manager's contract list with the deadline status, its filter, pages and states, and the review form that saves a contract.

### Modified Capabilities

- `auth`: the GERENTE menu gains "Contratos e avisos", and `/contratos` is denied to every other role.

## Impact

- Business: the manager sees every contract by urgency and which ones block a client when they end; a saved contract's notice deadline is always the server's (RN-19), the form only previews it.
- Security: the server enforces that only GERENTE reads and saves contracts (403 otherwise); the portal hides the page from other roles and never asks for it on their behalf. No new environment variable.
- API contract: consumes `GET /contratos` and `POST /contratos` as published in `openapi.json` of `backend-pta-squad-safira` on `develop` (after PR #62). The request never sends `dataLimiteAviso`, and empty optional fields are left out because the body schema is strict.
- Code: new `src/features/contracts`, `src/app/routes/contracts-page.tsx`, the router, `role-access.ts`, `StatusChip`, the MSW handlers, and the client portfolio and search moved to `src/shared/lib`.
- Downstream: IA-04 opens this form from the triage with the PDF's file name and document id; E03 adds the handled notices to this list.
