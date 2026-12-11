## Why

Two of DistriLux's six contracts passed their notice deadline unnoticed because the sales manager has to remember to open the contract list. E03 (US-022, US-017) shows her, on the dashboard and next to the menu entry, the contracts that need a decision and the orders stuck with finance, and lets her mark each contract notice as handled. The backend change `handle-contract-notices` adds `GET /avisos`, `POST /contratos/{id}/aviso-tratado`, and `avisoTratadoPorNome` in the contract list.

## What Changes

- **Dashboard notices** read `GET /avisos` instead of filtering the contract list. Title "{n} aviso(s) pedem ação", with:
  - each contract with "Marcar como tratado" and an in-place confirmation; a handled contract leaves the box;
  - each order with the chip "Aguardando financeiro há mais de 1 dia útil", client, salesperson, total, and "Abrir".
- **Contracts page:** a "Avisos tratados" block with "Contrato {número}: tratado por {nome} em {dd/mm/aaaa}".
- **Menu:** the pending count next to "Contratos e avisos" for the GERENTE.
- **Contract list schema** accepts `avisoTratadoPorNome`. **BREAKING coupling:** the backend change adds that field and the web reads the list with a strict schema, so this change ships in the same release as the backend one.

### Scope

- **Included:** the three screens above, the mark-as-handled action with its messages by `codigo`, and the shared notices data.
- **Out of scope:** the app's "Avisos" tab (mobile repository); undoing "handled"; marking orders (they leave when finance decides).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sales-dashboard`: the contract notices requirement now reads `/avisos`, includes the waiting orders, and offers "Marcar como tratado".
- `contracts`: the contract list shows the handled notices and accepts `avisoTratadoPorNome`.
- `auth`: the GERENTE's menu shows the pending count next to "Contratos e avisos".

## Impact

- **Business:** the manager sees and handles the notices where she already works; closes US-022 on the portal.
- **API contract:** reads `GET /avisos` and calls `POST /contratos/{id}/aviso-tratado`; the contract list schema gains `avisoTratadoPorNome`. Requires the backend `handle-contract-notices` in the same release.
- **Security:** only the GERENTE sees the notices and the count; FINANCEIRO and other roles never request `/avisos`. No new data beyond what the contract and order screens show.
- **Documentation:** this change and `docs/changes/handle-contract-notices.md`. ADR-003 already covers the shared notices data; no new ADR.
