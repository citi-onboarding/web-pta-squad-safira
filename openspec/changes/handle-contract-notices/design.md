## Context

See proposal.md. Today the dashboard box filters `GET /contratos` (`contractNoticesQueryOptions`, under the shared key `["contracts", "list"]`, ADR-003). The menu is built in `src/app/layout/app-shell.tsx` from `role-access.ts`. The contract list schema in `src/shared/lib/contract-list.ts` is strict and already accepts `avisoTratadoEm`.

## Goals / Non-Goals

**Goals:** one read of `GET /avisos` shared by the dashboard box and the menu count; marking a notice refreshes the box, the count, and the contract list.

**Non-Goals:** optimistic updates; the app's tab (mobile repository).

## Decisions

### 1. `GET /avisos` lives in `src/shared/lib/notices.ts`

The dashboard feature and the app shell both read it, so, as ADR-003 decides, its request, strict Zod schema, and query options (`["notices"]`) live in one shared module named after the data. The contract item reuses `contractListItemSchema`, as the server publishes one `ContractListItem`.

- **Rejected:** the menu reading the dashboard feature's query (the app layer may import features, but the count would then depend on a screen's module).

### 2. Marking a notice is a dashboard mutation

`features/dashboard/api/mark-notice-handled.ts` posts with no body and validates the returned detail loosely (only `id`), since no screen reads the detail. On success or on a 409 the mutation invalidates `["notices"]` and `["contracts"]`, so the box, the count, and the contract list read again. Messages are chosen by `codigo` from the Problem Details body.

- **Rejected:** removing the item from the cache by hand; a fresh read is simpler and the lists are small.

### 3. The count follows the dashboard refresh

The menu uses the same query options and the same one-minute and focus refresh as the dashboard, enabled only for the GERENTE.

### 4. Handled notices on the contracts page come from the contract list

They need no new request: the block filters the list the page already reads, before the status filter and the pages.

## Risks / Trade-offs

- [Coupled release] → The schema change breaks against the current backend only if the web ships first and the backend never does; both PRs ship together (backend ADR 0012).
- [Count while loading] → The count is hidden while loading or failing, so a slow server shows no number rather than a stale one.

## Migration Plan

Ships with the backend `handle-contract-notices`. Rollback reverts both.
