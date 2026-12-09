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
- `StatusChip` accepts the four result codes `SUCESSO`, `PARCIAL`, `FALHA`, and `EM_ANDAMENTO` with the server's text as `label`. The code alone chooses the look: filled with a check, tinted with a warning triangle, the error look with an X, and outlined with a clock. A chip with a server text wraps instead of overflowing.
- `/sync` (`sync-page.tsx`) is routed and listed in the ADMINISTRADOR menu after "Usuários".
- "Fila do financeiro" left the FINANCEIRO menu. "Clientes" is now the first entry and the initial page. The `/fila` placeholder left the router; `/fila` now takes a signed-in user to the initial page of their role.
- The rule that moves an address past the last page to the last one moved from `/pedidos` to `src/shared/lib/past-last-page.ts` (`pageToMoveTo`), used by both lists. It also exports `lastPage()`, the page count that `/sync`, `/pedidos`, and the rule itself share.
- MSW answers `GET /sync/registros` with an empty log by default.

## Resulting behavior

- The administrator opens "Sincronização com o ERP" and sees the title, "Roda pelo menos a cada hora e busca só o que mudou. A chave do ERP fica só no servidor.", and the cycles with Início (`dd/mm/aaaa hh:mm`, Recife), Tipo, Resultado, and Detalhe as the server writes them.
- Each result shows in the chip of its code, whatever its text says.
- Pages of 20 from the server, with the page in the address (`/sync?pagina=2`). An invalid page reads as the first; a page past the last moves to the last.
- Loading shows "Carregando sincronizações…"; a failure shows "Não foi possível carregar as sincronizações. Tente de novo." with "Tentar de novo"; no cycle shows "Nenhuma sincronização registrada ainda.".
- At 390 px each cycle is a card with the same four labels, without horizontal scrolling.
- VENDEDOR, GERENTE, and FINANCEIRO see "Você não tem acesso a esta página" at `/sync`, and the portal does not ask for the cycles.
- Finance signs in to "Clientes", sees "Clientes", "Pedidos", and "Painel do comercial" in the menu, and a saved `/fila` link takes them to "Clientes".

## Impact

- API: consumes `GET /sync/registros` (BACK-04, already in `develop` of the back end). No API change.
- Shared code: `StatusChip` gained the sync result codes; the existing statuses keep their texts and looks. `/pedidos` uses the shared past-last-page rule with the same behavior.
- Routing: `/sync` is new; `/fila` redirects to `/`, which sends each role to its initial page, so bookmarks to `/fila` no longer end on a dead page.
- Conflicts: PR #33 (churn risk screen) and the users screen pull request of S3T08 also change `role-access.ts` and `router.tsx`.

## Validations executed

| Command                                              | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                  | Exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `pnpm verify`                                        | Second run: typecheck, lint, 790 tests in 77 files, `openspec validate --all --strict` (12 passed), and the skills check passed. The first run, made while other test runs shared the machine, failed two `customer-pages.test.tsx` tests on timing waits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pnpm test:coverage`                                 | Failed on this Windows machine: 788 of 790 passed; `customer-pages.test.tsx` failed "finds a client typed with mistakes" and "keeps a term typed just before a page change" (`?busca=cnstru` instead of `?busca=constru`: a letter is lost while the search updates the address under the slower instrumented run). The same file with coverage on `develop`, without this change, also failed ("keeps a term typed just before a page change"); on this branch alone it passed 46 of 46. A run with `--retry 2` failed four tests of the same file. A run excluding that file failed one `order-editor.test.tsx` timing wait ("Unable to find role=table"), which passes alone and in `pnpm verify`. No coverage report was printed because of these pre-existing timing failures; none is in a file this change touches. |
| `pnpm build`                                         | Exit 0 (`tsc` and Vite build; the existing chunk size warning).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `pnpm test:e2e`                                      | 111 passed in 6.3 min, including `e2e/sync.spec.ts` (desktop and 390 px, light and dark, axe) and the updated `e2e/sign-in.spec.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `openspec validate add-erp-sync-log-screen --strict` | Valid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Red, Green, and Refactor evidence is in `tasks.md` (27 failing tests in Red; 152 passing after Green; 360 after Refactor).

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
