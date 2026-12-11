## Why

When a salesperson is on vacation the sales manager names a substitute (S3T18, question 7). The API already supports it (backend PRs #71 and #72), but the portal has no screen to manage substitutions and does not tell the substitute which clients are covered.

## What Changes

- New screen "Substituições" (`/substituicoes`), for the sales manager only: current and future substitutions, the ones without effect marked with their reason, "Indicar substituto", and "Encerrar" with confirmation on the screen.
- The substitute sees "Você está cobrindo a carteira de {nome} até {dd/mm/aaaa}." on the client list, which is their initial page.
- Clients and orders of a covered portfolio show "Carteira de {nome}".
- The session reads `substituicoesEmVigor` from `GET /auth/me`.

## Capabilities

### New Capabilities

- `vacation-substitutes`: managing substitutions and showing a covered portfolio to the substitute.

### Modified Capabilities

None. The existing `auth` requirements do not change.

## Impact

- Business: clients keep being served during vacations.
- Security: the server decides who sees which client and who manages substitutions. The portal only hides the screen from other roles and shows what the API returns.
- API contract: the backend change `add-vacation-substitute`, `openapi.json` of develop at `4c309d0`, plus the list item of branch `feat/substitutionNoEffect` (backend PR #74, commit `6488bda`): `situacao` `SEM_EFEITO` and `motivoSemEfeito`. Four operations under `/substituicoes` and the `substituicoesEmVigor` property of `GET /auth/me`. No field is added by the portal.
- ADR: not needed. The shared coverage helper follows ADR-003.

## In scope

The screen, the notice, the label, their Zod schemas, unit tests and Playwright + axe tests.

## Out of scope

Notifying the substitute, substitution per client, dashboard, mobile app, and any backend change.
