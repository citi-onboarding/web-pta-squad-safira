## Why

DistriLux answered that an expired contract MUST bar the order submission and warn the salesperson; the renewal the sales manager records in "Contratos" releases it. The API already does this (backend develop 339410f, ADR-0011), but the portal neither warns before sending nor explains the refusal (card S3T15).

## What Changes

- The client's profile, the order screen, and the order page show "Contrato do cliente vencido em {dd/mm/aaaa}. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial." when the API says the contract is expired.
- "Enviar ao ERP" and the phone bar's "Enviar" are disabled for such an order, with the reason visible. Building and saving the draft do not change.
- A `422` with `codigo` `CONTRATO_VENCIDO` (the contract expired while the screen was open) shows the same message and reads the order again.

In scope: the three screens above, the submission refusal, and the response validation of `contratoVencidoEm`.

Out of scope: any backend change; computing or comparing expiry dates in the browser; the triage screens (the alert comes from the API and already appears in the result); "+ Novo pedido", the draft opening, and "Salvar rascunho e sair"; the manager app.

## Capabilities

### New Capabilities

Not applicable.

### Modified Capabilities

- `customers`: the client's profile warns about an expired contract.
- `orders`: the order screen and the order page warn about it, sending is disabled with the reason, and the `CONTRATO_VENCIDO` refusal is handled.

## Impact

- Business: no order of a client with an expired contract reaches the ERP, and the person knows why and whom to ask.
- Security: no change. The block is enforced by the server; the disabled button is only guidance.
- API contract (backend develop 339410f): `GET /clientes/{id}` answers `contratoVencidoEm` (`YYYY-MM-DD` or `null`); every order answer carries `cliente.contratoVencidoEm`; `POST /pedidos/{id}/enviar` may answer `422` `CONTRATO_VENCIDO` with `contratoVencidoEm`. The portal requires these fields, so it must be deployed after that backend.
