## Context

See proposal.md. The feature `src/features/churn-risk` of `add-churn-risk-screen` (web branch `feat/churnRiskScreen`, top `0f0f084`) already has the list schema, `getChurnRiskList`, `churnRiskListQueryOptions(client, filters, scope)`, `hasCurrentContact` and the shared `RiskChip`. The salesperson's initial page is the first menu entry, `/clientes` (`menuByRole.VENDEDOR`), rendered by `src/app/routes/customers-page.tsx`.

## Goals / Non-Goals

**Goals:**

- Reuse the S3T05 query, schemas and contact rule; add one component to `features/churn-risk` and compose it in the page.

**Non-Goals:**

- A new endpoint or query parameter (the backend card says "nothing to do").
- Paging or a limit: the contract returns the whole portfolio list (about 120 clients in the company, a few per salesperson at high risk).

## Decisions

- **Where it lives.** A `SellerChurnRiskBlock` in `features/churn-risk/components`, rendered by `CustomersPage` only when the session is VENDEDOR. `src/app` may import features; `features/customers` does not import `churn-risk`. Rejected: putting the block inside `CustomerList` (a feature importing another).
- **Same query as the page.** `churnRiskListQueryOptions(client, {}, "assigned")`, the same key the salesperson's `/clientes-em-risco` uses without filters, so going to "Ver todos" reuses the cache and the page still reads again (`staleTime: 0`). The high band is filtered on the client: the contract has no band filter and the card says "this screen filters the high band".
- **Position.** Between the heading and the search, so the salesperson sees it first (US-028 "when he opens the initial page"). At 390 px each client is a short entry (name, reason, contact), not a table. Rejected: below the client list, where a long portfolio hides it.
- **Empty and not calculated.** Card: "the block does not appear (or the text …), to decide with the PM in the PR". Chosen: with a calculation and no high-band client, show the text, so the salesperson knows the portal checked; with no calculation, show nothing, because the page "Clientes em risco" already explains it and the block would only say "nothing yet". Both are one condition each, easy to switch if the PM chooses otherwise.
- **Contact text.** "Contato até {dd/mm/aaaa}" or, when late, only the chip "Contato atrasado" (the card's "or"). A contact recorded on this calculation (`hasCurrentContact`) replaces both with "Contato em {dd/mm/aaaa}: {resultado}" (question 20), without the name: in the salesperson's own block it is almost always theirs.
- **Recording the contact.** Question 20 made the salesperson record the attempt. The block uses `useContactRecording` from `add-churn-risk-screen` (same dialog, answers, banner and focus) and a `RecordContactButton` per entry without a current contact. The banner shows inside the card.
- **Calculation time.** The list's top `calculadoEm`, once in the block header (RN-20). Every item of the list belongs to the latest calculation, so a per-item date repeats the same value.
- **Failure.** The block's own error text and retry; the customers query is independent, so the search keeps working.
- **Default MSW handler.** `GET */clientes-em-risco` answers "no calculation" in `src/shared/testing/msw/handlers.ts`, so tests of `/clientes` that do not care about risks stay quiet (`onUnhandledRequest: "error"`).

## Risks / Trade-offs

- [The branch depends on `feat/churnRiskScreen`, not merged yet] → Open the pull request against `develop` only after that one merges, or point it at `feat/churnRiskScreen` and change the base after the merge.
- [The PM may choose to hide the block when empty] → One condition and one scenario change.
- [Backend PR #53 not deployed] → MSW with the contract's shapes; verify against the backend after #53 reaches `develop`.

## Migration Plan

Not applicable: an additive block. Rollback is reverting the pull request.
