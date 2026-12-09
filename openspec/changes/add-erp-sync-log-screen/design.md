## Context

See `proposal.md` for the motivation. The `erp-sync` feature already reads `GET /sync/status` for the header indicator. The order list (`/pedidos`) sets the pattern for a server-paged list: the page lives in the address, the previous page stays on screen while the next one loads, and an address past the last page moves to the last page. `StatusChip` in `src/shared/components/ui/` draws every status of the portal and takes its text from `STATUS_LABELS`. `role-access.ts` holds the menus; the first entry of each role is its initial page, and `canOpen` denies any address outside the role's menu and extra paths.

## Goals / Non-Goals

**Goals:**

- Reuse the `erp-sync` feature for the API call, the query, and the list. No new feature.
- Keep every interface text of the cycles exactly as the server sends it.

**Non-Goals:**

- No client-side sorting, filtering, or cycle detail.
- No change to the header indicator or the ERP down banner.

## Decisions

### The sync result is a variant of the shared status chip

`StatusChip` gains the four result codes `SUCESSO`, `PARCIAL`, `FALHA`, and `EM_ANDAMENTO`. For these codes the chip requires the text as a property, because the server writes it (`resultadoTexto`). The look comes from the code: `SUCESSO` filled with a check (positive, like "Enviado ao ERP"), `PARCIAL` tinted with a warning triangle (attention, like "Bloqueado por crédito"), `FALHA` the error look with an X (the only red), and `EM_ANDAMENTO` outlined with a clock (informative, like "Aguardando financeiro"). A server text can be long ("Limite de uso atingido (429) · aguardou 60 s e continuou"), so the chip with a server text may wrap instead of overflowing at 390 px.

The list of result codes lives only in `StatusChip` (`SYNC_RESULT_CHIPS`). The schema reads `resultado` as any text, so a code the backend adds later does not fail the whole page: the chip shows it with the informative look (PM review of PR #35, second round). The text sits in its own `span` with `min-w-0 break-words`, so a long word cannot push the chip out of the card.

The contract has no cycle id, so the row key is the row position alone (`String(index)`), without data that would look like an identity. Asking the backend for an `id` is left to a later task.

Alternative rejected: a separate chip inside `erp-sync`. `DESIGN.md` routes every status through `StatusChip`, and a feature-only chip could not be reused by another screen.

### Data access

`getSyncRuns(client, pagina)` in `erp-sync/api` validates the answer with a Zod schema copied by hand from `openapi.json` (`SyncRunPage` and `SyncRun`, `develop` at commit `5d2aaef`). `syncRunsQueryOptions(client, pagina)` uses the key `["erp-sync", "runs", pagina]`, which includes the only input of the request, and keeps the previous page as placeholder data, as the order list does. `iniciouEm` is read with `apiTimestamp` and shown with `formatDateTime` (Recife).

### Page in the address

`/sync?pagina=N`, read with the shared `parsePage`. Page 1 has no parameter. When the server answers a page past the last with no cycle, the page replaces the address with the last page. That rule was copied in `/pedidos`; the Refactor moved it to `src/shared/lib/past-last-page.ts`, which both lists use, as the task asks for what the lists share. `lastPage()` lives in `paginate.ts`, with the other page arithmetic, and `past-last-page.ts` imports it from there.

`parsePage` reads a page above 10000 as 10000, the largest page the backend accepts on its other lists. Without the limit, `?pagina=99999999999999999999` reached the server as a number it refuses with 400, and "Tentar de novo" could never succeed. Page 10000 answers with no cycle and the real total, so the usual move to the last page follows. `/pedidos` and the client lists share the same reading.

While the page past the last one is still on the screen as placeholder data, the page shows the loading state, so the empty message never shows by mistake. After a page change the focus goes to a hidden "Página X de Y." at the top of the list, as in the order list; otherwise the focus fell on `body` when "Próxima" turned into plain text on the last page.

### Interface texts

The title, the text, the column names, and the empty message come from the task (prototype). The loading and error texts follow the portal's pattern for lists ("Carregando …" and "Não foi possível carregar … Tente de novo."), as the task asks for loading and error states without giving their words.

### Finance initial page

"Fila do financeiro" leaves the FINANCEIRO menu, so "Clientes" becomes the first entry and the initial page. The `/fila` placeholder leaves the router, and `/fila` redirects to `/`, which sends each signed-in user to the initial page of their role. A saved link therefore lands on a useful page instead of an access denial with no way forward (PM review of PR #35). `canOpen` still denies `/fila` to every role because no menu lists it. When E07 is delivered, it brings back the page, the route, and the menu entry.

### No ADR

The change is local to two screens and reversible. It adds no dependency and no cross-cutting pattern.

## Risks / Trade-offs

- [The task's FRONT-12 pull request also changes `role-access.ts` and `router.tsx`] → It is updated with `develop` after this pull request is merged, as the task says.
- [PR #33 (churn risk screen) also changes `role-access.ts`, `role-access.test.ts`, and `router.tsx`] → The second to merge resolves the conflict; the entries do not overlap.
- [A server text longer than expected] → The chip wraps; the phone card does not scroll sideways (Playwright check at 390 px).

## Migration Plan

Frontend only. Rollback is a revert of the pull request.
