---
change_id: add-vacation-substitute-screen
date: 2026-12-10
status: in-progress
owners: [Gabriel Freitas de Albuquerque]
tags: [portfolio, substitutions]
related_adrs: []
openspec_change: openspec/changes/add-vacation-substitute-screen/
---

# Vacation substitute (S3T18)

## Objective

Let the sales manager name a substitute for a salesperson on vacation, and show the substitute which clients and orders are covered.

## Change made

- New screen `/substituicoes` for the sales manager (`src/features/vacation-substitutes`).
- `substituicoesEmVigor` is part of the session; after a salesperson signs in the portal reads `GET /auth/me`, because the sign-in answer does not have it.
- Notice on the client list and `PortfolioLabel` on clients and orders, matched by salesperson code (`src/shared/lib/portfolio-coverage.ts`).

## Resulting behavior

- The manager lists, creates, and ends substitutions; ending asks for confirmation on the screen.
- A substitution that gives no coverage shows "Sem efeito" and its reason, and can still be ended.
- Each refusal of the API is explained next to a field, by its `codigo`.
- The substitute reads "Você está cobrindo a carteira de {nome} até {dd/mm/aaaa}." and sees "Carteira de {nome}" on the client list and profile, the clients at risk, and the order list, page, and assembly screen.

## Impact

- Needs the API of backend PRs #71, #72, and #74. `motivoSemEfeito` is required, so the list does not load against an API without #74. A `GET /auth/me` without `substituicoesEmVigor` reads as covering nobody.
- The manager's menu has one more entry.

## Validations executed

With Node 22, on 2026-12-10 and 2026-12-11:

- `pnpm format:check`: passed.
- `pnpm verify`: passed (typecheck, lint, 108 files and 1446 tests, OpenSpec 19 of 19 strict, skills check).
- `pnpm test:coverage`: passed, 98.15% statements and 95.01% branches.
- `pnpm build`: passed.
- `pnpm test:e2e`: passed, 180 tests, after updating the manager menu expected by `e2e/sign-in.spec.ts`.

The e2e tests simulate the API; the acceptance script of the card was not run against the real backend.

## Related artifacts

- [Proposal](../../openspec/changes/add-vacation-substitute-screen/proposal.md)
- [Design](../../openspec/changes/add-vacation-substitute-screen/design.md)
- [Tasks](../../openspec/changes/add-vacation-substitute-screen/tasks.md)
- [Specification](../../openspec/changes/add-vacation-substitute-screen/specs/vacation-substitutes/spec.md)
- ADR: not applicable.

## Usage

The manager opens "Substituições", chooses "Indicar substituto", and fills the two salespeople and the period.

## Implementation notes

Provisional choices to confirm with Safira:

1. While covering, the client list says "Mostrando a sua carteira e as que você está cobrindo" instead of "só a sua carteira". This text is not in the card.
2. The clients at risk page and block still say "da sua carteira", also for covered clients.
3. For a salesperson, the initial page and the client list are the same page, so the notice appears once there.
4. The label also appears on orders and clients at risk; the card names only clients.
5. The triage client picker does not mark covered clients.
6. `VENDEDOR_INVALIDO` marks both salesperson fields, because the API does not say which is invalid.
7. The new texts of the screen (subtitle, field errors, confirmation, and result messages) are not in the card.
8. The creation form is a dialog; the end confirmation is inline under the row.

### PM review of PR #45 (2026-12-11)

- The pull request base moved from `main` to `develop`, and `develop` was merged (the expired contract banner of #44 and the portfolio label now sit side by side in the client profile).
- The substitution list pages 25 per page in the browser, with the page in the address (Sprint 3 rule: every list pages).
- The OpenSpec change was renamed `add-vacation-substitute-screen`, as the task asks, so it no longer shares the backend change name.
- The `SEM_EFEITO` situation, open at the review, is done below.

### Substitutions without effect (PM adjustment, 2026-12-11)

- The list item follows backend PR #74 (`6488bda`): `situacao` accepts `SEM_EFEITO`, and `motivoSemEfeito` is read.
- The screen shows "Sem efeito" with the reason in text, beside it when there is room and below it on a narrow screen.
- The e2e order gained `cliente.contratoVencidoEm`: without it the order page of the substitute scenario failed to load since the expired contract work was merged.
- Validations with Node 22: `pnpm format:check` passed; `pnpm verify` passed (110 files, 1561 tests, OpenSpec 21 of 21 strict); `pnpm build` passed; `e2e/vacation-substitutes.spec.ts` passed, 8 tests. `pnpm test:coverage` and the rest of the e2e suite were not run.
