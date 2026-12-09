---
change_id: add-erp-sync-log-screen
date: 2026-12-08
status: in-progress
owners: [Luana Allatta Guerra]
tags: [erp-sync, auth, administrator, finance]
related_adrs: []
openspec_change: openspec/changes/add-erp-sync-log-screen/
---

# ERP synchronization log and finance initial page (FRONT-11)

## Objective

Give the administrator the ERP synchronization log (PRD 4.2, US-002), so Lucas can see what each cycle did and when the portal tried again. Also make finance start on a real page instead of the "Fila do financeiro" placeholder (US-001).

## Change made

- `erp-sync` gained `getSyncRuns`, `syncRunsQueryOptions` (key `["erp-sync", "runs", pagina]`, previous page kept while the next loads), the `SyncRun` and `SyncRunPage` schemas copied from `openapi.json` of the back end (`develop`, commit `5d2aaef`), the screen texts, `syncLogAddress`, and `SyncRunList`.
- `StatusChip` accepts the four result codes `SUCESSO`, `PARCIAL`, `FALHA`, and `EM_ANDAMENTO` with the server's text as `label`. The code alone chooses the look: filled with a check, tinted with a warning triangle, the error look with an X, and outlined with a clock. A chip with a server text wraps instead of overflowing, and its text breaks inside the chip (`min-w-0 break-words`). A result code the portal does not know shows its text in the informative chip; the schema reads `resultado` as text, so the list of codes lives only in `StatusChip`.
- `/sync` (`sync-page.tsx`) is routed and listed in the ADMINISTRADOR menu after "Usuários".
- "Fila do financeiro" left the FINANCEIRO menu. "Clientes" is now the first entry and the initial page. The `/fila` placeholder left the router; `/fila` now takes a signed-in user to the initial page of their role.
- The rule that moves an address past the last page to the last one moved from `/pedidos` to `src/shared/lib/past-last-page.ts` (`pageToMoveTo`), used by both lists. `lastPage()`, the page count that `/sync`, `/pedidos`, the rule, and `paginate()` share, lives in `paginate.ts`.
- `parsePage` reads a page above 10000 as 10000, the largest page the back end accepts on its lists, so a huge number in the address no longer ends in a 400 that "Tentar de novo" cannot fix.
- `SyncRunList` takes the focus to a hidden "Página X de Y." at the top after a page change, as the order list does. Its row key is the row position alone, because the contract has no cycle id.
- MSW answers `GET /sync/registros` with an empty log by default.

## Resulting behavior

- The administrator opens "Sincronização com o ERP" and sees the title, "Roda pelo menos a cada hora e busca só o que mudou. A chave do ERP fica só no servidor.", and the cycles with Início (`dd/mm/aaaa hh:mm`, Recife), Tipo, Resultado, and Detalhe as the server writes them.
- Each result shows in the chip of its code, whatever its text says.
- Pages of 20 from the server, with the page in the address (`/sync?pagina=2`). An invalid page reads as the first; a page above 10000 reads as 10000; a page past the last moves to the last, showing the loading state (never the empty message) while it moves. After a page change the focus goes to the top of the new page, which reads "Página X de Y.".
- Loading shows "Carregando sincronizações…"; a failure shows "Não foi possível carregar as sincronizações. Tente de novo." with "Tentar de novo"; no cycle shows "Nenhuma sincronização registrada ainda.".
- At 390 px each cycle is a card with the same four labels, without horizontal scrolling.
- VENDEDOR, GERENTE, and FINANCEIRO see "Você não tem acesso a esta página" at `/sync`, and the portal does not ask for the cycles.
- Finance signs in to "Clientes", sees "Clientes", "Pedidos", and "Painel do comercial" in the menu, and a saved `/fila` link takes them to "Clientes".

## Impact

- API: consumes `GET /sync/registros` (BACK-04, already in `develop` of the back end). No API change.
- Shared code: `parsePage` caps the page at 10000 for every list that reads it (`/sync`, `/pedidos`, the client lists, the dashboard); before, `/pedidos?pagina=10001` also got a 400. `StatusChip` gained the sync result codes; the existing statuses keep their texts and looks. `/pedidos` uses the shared past-last-page rule with the same behavior.
- Routing: `/sync` is new; `/fila` redirects to `/`, which sends each role to its initial page, so bookmarks to `/fila` no longer end on a dead page.
- Conflicts: PR #33 (churn risk screen) and the users screen pull request of S3T08 also change `role-access.ts` and `router.tsx`.

## Validations executed

Run after the PM review fixes and the local code review, on commit `715403a`, one gate at a time.

| Command                                              | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm format:check`                                  | Exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `pnpm verify`                                        | Typecheck, lint, `openspec validate --all --strict` (13 passed), and the skills check passed. Tests: 852 of 855 passed in 80 files; the 3 failures are timing waits in `customer-pages.test.tsx` ("finds a client typed with mistakes, without asking the API again", "keeps the field and the list together after the browser back button", "keeps a term typed just before a page change"). A clean `develop` worktree fails the same file in the same way (4 of 805), and the file passes alone on this branch (46 of 46). This change does not touch it. |
| `pnpm test:coverage`                                 | 850 of 855 passed. The 5 failures are pre-existing timing waits in files this change does not touch: 4 in `customer-pages.test.tsx` and "refuses a 51st line but still sums into an existing one" in `order-editor.test.tsx`; the two files pass alone (94 of 94). With failures, Vitest prints no coverage report. CI does not run this gate; it runs `format:check`, `verify`, and `build`, which passed on this commit.                                                                                                                                   |
| `pnpm build`                                         | Exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `pnpm test:e2e`                                      | 121 passed in 5.7 min, including `e2e/sync.spec.ts` (desktop and 390 px, light and dark, axe; finance starts at "Clientes" and `/fila` lands there), `e2e/sign-in.spec.ts`, and `e2e/dashboard.spec.ts`.                                                                                                                                                                                                                                                                                                                                                     |
| `openspec validate add-erp-sync-log-screen --strict` | Valid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

Red, Green, and Refactor evidence is in `tasks.md`: 27 failing tests in the first Red, 5 failing tests in the Red of the PM review fixes (section 7), and 8 in the Red of the second round (section 8).

## Related artifacts

- Proposal: [proposal.md](../../openspec/changes/add-erp-sync-log-screen/proposal.md)
- Specifications: [erp-sync](../../openspec/changes/add-erp-sync-log-screen/specs/erp-sync/spec.md), [auth](../../openspec/changes/add-erp-sync-log-screen/specs/auth/spec.md), [customers](../../openspec/changes/add-erp-sync-log-screen/specs/customers/spec.md)
- Design: [design.md](../../openspec/changes/add-erp-sync-log-screen/design.md)
- Tasks: [tasks.md](../../openspec/changes/add-erp-sync-log-screen/tasks.md)
- ADR: Not applicable. The change is local to two screens and reversible, adds no dependency, and sets no cross-cutting pattern.

## Usage

Sign in as an administrator and choose "Sincronização com o ERP" in the menu, or open `/sync`.

## Implementation notes

- Running a synchronization from the screen (US-003, E01) and the detail of each cycle are out of scope.
- The loading and error texts follow the portal's other lists; the task gives only the empty message.
- When E07 (US-008) is delivered, it brings back the page, the `/fila` route, and "Fila do financeiro" in the FINANCEIRO menu.
