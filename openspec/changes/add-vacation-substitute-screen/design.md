## Context

The backend change `add-vacation-substitute` (develop `4c309d0`) owns the rules. The portal presents `GET /substituicoes`, `GET /substituicoes/vendedores`, `POST /substituicoes`, `POST /substituicoes/{id}/encerrar`, and `GET /auth/me`.

## Goals / Non-Goals

Goals: manage substitutions and make a covered portfolio visible. Non-goals: repeating server rules in the browser.

## Decisions

- **Feature `vacation-substitutes`** holds the screen, its schemas, and requests.
- **`src/shared/lib/portfolio-coverage.ts`** holds the schema of `substituicoesEmVigor` and the match by `codigoVendedor`, because auth, customers, churn risk, and orders need it (ADR-003). Routes read the session and pass the list down.
- **The sign-in answer has no `substituicoesEmVigor`**, so after a salesperson signs in the portal reads `GET /auth/me`; if that fails, it keeps the sign-in answer.
- **A missing `substituicoesEmVigor` reads as empty**, so a portal deployed before the API still signs people in. Rejected: requiring it, which would block everyone for an optional notice.
- **The form is a dialog**, like the users screen. **The end confirmation is inline under the row** ("na própria tela").
- **`VENDEDOR_INVALIDO` marks both salesperson fields**, because the API does not say which.
- **The reason of "Sem efeito" comes from `motivoSemEfeito`**, which the portal only translates; it does not work out coverage. The field is required, so the portal must not be deployed before backend PR #74.
- **`PERIODO_INVALIDO` picks the field** by comparing the two typed dates.

## Risks / Trade-offs

- The session is cached for a minute, so a notice can outlive an ended substitution until the next read. The data itself is filtered by the server on every request.
- The triage client picker does not mark covered clients.

## Open Questions

Provisional choices to confirm with Safira are listed in `docs/changes/add-vacation-substitute-screen.md`.
