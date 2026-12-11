## 1. SDD

- [x] 1.1 Read E03, the backend change `handle-contract-notices`, and the `add-contracts-screen` and `add-sales-dashboard-screen` changes. Write the proposal, the design, and the `sales-dashboard`, `contracts`, and `auth` deltas.
- [x] 1.2 Run `openspec validate handle-contract-notices --strict`: valid.

## 2. Red

- [x] 2.1 Developer writes the tests first: the notices schema and query (`/avisos`), the contract list accepting `avisoTratadoPorNome`, the dashboard box (contracts, orders, count, confirmation, cancel, each refusal message, finance without request), the "Avisos tratados" block (line, Recife day, hidden, filter), and the menu count (shown, hidden, other roles without request); the e2e with axe for the box and the block.
- [x] 2.2 Run them and record the expected failures. `pnpm exec vitest run` on the notices, contract list, app shell, dashboard, and contracts page tests: 5 files fail, 34 of 99 tests fail and 65 pass. `notices.test.ts` cannot import `./notices`; the menu has no "Contratos e avisos 3 avisos pendentes" link; the contracts page tests fail because the strict list refuses `avisoTratadoPorNome`; the dashboard has no "Avisos" box with orders and "Marcar como tratado". `pnpm typecheck` fails only on the missing `@/shared/lib/notices` and the unknown `avisoTratadoPorNome`. The e2e was not run in this phase.

## 3. Green

- [x] 3.1 Add `src/shared/lib/notices.ts`, extend `contract-list.ts`, the mark-handled API and mutation, the box, the block, and the menu count.
- [x] 3.2 Run the Red tests, typecheck, and lint, and record the results. The old `contractNoticesQueryOptions` and its test leave with the contract-list notices. First run: 3 of 112 fail. The menu link's name lost the space before "3 avisos pendentes", because the name trims each element's text; the space moved outside the hidden span. A test matched the question as well as the contract line; it now matches the line. Then 7 files, 112 of 112; typecheck and lint pass. `pnpm exec playwright test e2e/dashboard.spec.ts e2e/contracts.spec.ts` on a fresh build: 24 of 24.

## 4. Refactor

- [x] 4.1 Improve without changing behavior; rerun the affected tests. `contract-notices.tsx` becomes `notices-box.tsx` (`NoticesBox`), since it now shows orders too, and the success and refusal paths share `readAgain`. 7 files, 112 of 112; typecheck and lint pass.

## 5. Consolidation

- [x] 5.1 Review with `/citi-review-change` and `/citi-code-review`, and fix the findings with tests.
  - Fixed: the box's "Marcar como tratado" buttons and "Abrir" links had the same name for every notice, so a screen reader could not tell them apart. Spec first: the scenario "Actions read with their notice". Red: "reads each action with its contract or order" found no button named "Marcar como tratado o aviso do contrato CT-2026-014". Green: hidden text names the contract and the order; two tests that matched `/CT-2026-014/` now match the contract line. Dashboard 52 of 52; typecheck and lint pass.
  - Kept, noted: focus returns to the page after the question closes, as in the triage's "Descartar"; a refusal message leaves with the box when the read again lists no notice.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`, and record the results.
  - Format passes. `verify`: 104 files, 1424 of 1424, OpenSpec 19 of 19. `build` passes. `test:e2e`: 176 of 176.
  - `test:coverage`: 4 of 1424 time out, all in `customer-pages.test.tsx`, a file this change does not touch. A clean `develop` (6107060) on the same machine fails 7, including those 4.
- [x] 5.3 Write `docs/changes/handle-contract-notices.md` and evaluate an ADR. Written. ADR not needed: ADR-003 already decides the shared notices data.

## PM review (11/12)

- [x] Merged `develop` (#51 had added `avisoTratadoPorNome` too): kept this branch's line and comment; dropped the duplicate list test and the duplicate requirement sentence, which `accept-backend-contract-fields` already covers.
- [x] Spec first: the 409 message stays when no notice is left; "Cancelar" clears a failure and gives the focus back; the waiting order uses the `AGUARDANDO_FINANCEIRO` status chip; the handled time reads with more than three fractional digits; saving a contract reads the notices again.
- [x] Red: 5 failures (notices not read after saving, a time with microseconds, the message lost with the last notice, Cancelar keeping the failure and losing the focus, the hand-made order chip). Green: `NOTICES_KEY` invalidated on save, `apiTimestamp`, the box keeps the failure when empty, `mark.reset()` and the focus on Cancelar, `StatusChip` for the order, `rounded-tile` on the menu badge, `totalCentavos` at least 0. 467 tests in the affected folders.
