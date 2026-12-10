---
change_id: block-expired-contract-orders
date: 2026-12-10
status: in-progress
owners: [Gabriel Freitas de Albuquerque]
tags: [customers, orders, contracts]
related_adrs: []
openspec_change: openspec/changes/block-expired-contract-orders/
---

# Expired contract warning and blocked sending (S3T15, web)

## Objective

Warn the salesperson that a client's contract expired before and when an order cannot be sent for it. DistriLux answered that an expired contract bars the submission until the sales manager records the renewal in "Contratos".

## Change made

- `contratoVencidoEm` is validated on the client's profile and on `cliente` of every order answer, and `CONTRATO_VENCIDO` is a submission refusal (backend `develop` 339410f, #64 and #65).
- The warning text is `src/shared/lib/expired-contract.ts` and its banner `src/shared/components/ui/expired-contract-banner.tsx`, used by `customers` and `orders`.
- `contractWarningDate` (`features/orders/types/submission.ts`) holds the statuses that warn.
- The refusal shows the banner only when the order on screen does not already warn.
- The portal never computes or compares expiry dates.

## Resulting behavior

- Client's profile: the warning with the date when expired, nothing when `null`. "+ Novo pedido" and the triage link do not change.
- Order screen: the warning; "Enviar ao ERP" and the phone bar's "Enviar" disabled with the reason visible; items and "Salvar rascunho e sair" work as before.
- Order page: the warning in `RASCUNHO`, `BLOQUEADO_POR_CREDITO`, and `ERRO_DE_ENVIO`.
- `422` `CONTRATO_VENCIDO`: the order is read again and one warning is shown. In an order locked in `ERRO_DE_ENVIO`, the send error with "Tentar de novo" follows it.
- A client without an expired contract sees no change.

## Impact

- The new fields are required: deploy after backend 339410f, otherwise the profile and every order fail to load.
- No route, environment, or dependency change. No change to the manager app.
- Test fixtures of orders and profiles gained `contratoVencidoEm: null`.
- ADR: not warranted. The change is local to two features and reversible; it adds one shared presentational piece under the existing feature boundaries.

## Validations executed

Run on 2026-12-10 with Node 22.24.0 (the machine's default is Node 26, under which the theme and triage tests fail for reasons unrelated to this change).

| Step                  | Command                                                                                                                | Result                                                                                                                                                     |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Red (unit and screen) | `pnpm exec vitest run`                                                                                                 | 21 failed, 1244 passed of 1265: 19 new tests of this change and 2 in `customer-pages.test.tsx`; 9 new tests passed because they describe existing behavior |
| Red (e2e)             | `pnpm exec playwright test e2e/expired-contract.spec.ts`                                                               | 12 of 12 failed (bundle built with `vite build`, because the typecheck fails at Red)                                                                       |
| Green                 | `vitest run src/features src/shared/lib` and the customer and order route tests                                        | 834 passed, 1 failed of 835 (a typing test in `customer-pages.test.tsx`)                                                                                   |
| Refactor              | `vitest run src/features/orders src/features/customers` and the two shared tests; then `customer-pages.test.tsx` alone | 332 of 332; 46 of 46                                                                                                                                       |
| Format                | `pnpm format:check`                                                                                                    | passed                                                                                                                                                     |
| Verify                | `pnpm verify`                                                                                                          | first run failed: 3 tests timed out and 2 workers did not start; with `VITEST_MAX_WORKERS=2`: exit 0, 1267 of 1267 tests, 17 of 17 specs                   |
| Coverage              | `pnpm test:coverage`                                                                                                   | 2 workers: 4 failed; 1 worker: 2 failed; 1 worker again: 1267 of 1267, statements 97.86%, branches 94.58%, functions 97.36%, lines 97.85%                  |
| Build                 | `pnpm build`                                                                                                           | passed                                                                                                                                                     |
| E2E                   | `pnpm test:e2e`                                                                                                        | 157 of 157 passed                                                                                                                                          |
| Spec                  | `openspec validate block-expired-contract-orders --strict`                                                             | valid                                                                                                                                                      |

The unit tests that failed in some runs were timing failures on a loaded machine, in a different set each time, mostly in the client list (`customer-pages.test.tsx`) and the order screen. A full coverage run of a clean copy of `origin/develop` did not reproduce them (1236 of 1237; the failure needs a git repository), so they are not proven to predate this change. No test or timeout was changed to hide them.

## Related artifacts

- [Proposal](../../openspec/changes/block-expired-contract-orders/proposal.md)
- Specifications: [customers](../../openspec/changes/block-expired-contract-orders/specs/customers/spec.md), [orders](../../openspec/changes/block-expired-contract-orders/specs/orders/spec.md)
- [Design](../../openspec/changes/block-expired-contract-orders/design.md)
- [Tasks](../../openspec/changes/block-expired-contract-orders/tasks.md)
- ADR: Not applicable (see Impact). The backend rule is ADR-0011 of `backend-pta-squad-safira`.

## Usage

Not applicable: the warning appears by itself. To release an order, the sales manager records the renewal in "Contratos".

## Implementation notes

### Provisional choices for Safira

| Choice                                                                                                                  | What Safira may change | Where                                                                      |
| ----------------------------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------- |
| Reason next to "Enviar ao ERP": "O pedido não pode ser enviado até a renovação do contrato."                            | the wording            | `SEND_NEEDS_CONTRACT_RENEWAL` in `features/orders/types/order-messages.ts` |
| The order warns in `RASCUNHO`, `BLOQUEADO_POR_CREDITO`, and `ERRO_DE_ENVIO` only                                        | the list of statuses   | `CONTRACT_WARNING_STATUSES` in `features/orders/types/submission.ts`       |
| "Tentar de novo" stays enabled in `ERRO_DE_ENVIO`, because the API reconciles with the ERP before checking the contract | disable it             | `onRetry` in `features/orders/components/submission-banner.tsx`            |
| The banner uses the `info` tone: `DESIGN.md` has no tone for a warning that blocks an action and keeps red for errors   | the tone               | `shared/components/ui/expired-contract-banner.tsx`                         |

### Decisions taken during the implementation

- The phone bar shows the short "Contrato vencido: envio bloqueado." (the full sentence does not fit at 390 px), only while that is the reason in force. Wording: `SEND_NEEDS_CONTRACT_RENEWAL_SHORT`; place: `order-phone-bar.tsx`.
- The warning sits above the submission panel, so in a locked order it comes before the send error.
- An order barred by credit with an expired contract shows both its credit banner and the contract warning.
- The read-only order page (finance) shows the warning too, with the card's text unchanged.
- If the order cannot be read after the refusal, the warning comes from the refusal and "Enviar ao ERP" stays enabled; pressing it is refused again by the server.

### Known limitations

- A renewal made while the screen is open releases the send only when the order is read again (reload, or returning to the screen).
- The seed client C9006 was not checked against a running backend; the browser tests simulate the API.
