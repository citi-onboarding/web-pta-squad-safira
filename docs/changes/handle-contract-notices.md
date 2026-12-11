---
change_id: handle-contract-notices
date: 2026-12-10
status: in-progress
owners: [Luana Allatta Guerra]
tags: [dashboard, contracts, notices, navigation, e03]
related_adrs: [ADR-003]
openspec_change: openspec/changes/handle-contract-notices/
---

# Contract and order notices on the portal (E03, web)

## Objective

Two of DistriLux's six contracts passed their notice deadline unnoticed. The sales manager had to remember to open the contract list. This change shows her the contracts that need a decision and the orders stuck with finance, on the dashboard and next to the menu entry, and lets her mark each contract notice as handled (US-022, US-017).

## Change made

- `src/shared/lib/notices.ts` reads `GET /avisos` with a strict schema under the query key `["notices"]`. It refreshes like the dashboard: every minute and on focus. The contract item reuses `contractListItemSchema`, which gains `avisoTratadoPorNome`.
- The dashboard's box (`features/dashboard/components/notices-box.tsx`) replaces the contract-list notices. It shows the contracts, the orders, "Marcar como tratado" with a confirmation in place, and the refusal messages.
- `features/dashboard/api/mark-notice-handled.ts` posts `POST /contratos/{id}/aviso-tratado` and reads the refusal by `codigo`. After a success or a 409, `["notices"]` and `["contracts"]` are read again.
- The app shell counts the pending notices next to "Contratos e avisos" for the GERENTE, from the same query.
- The contracts page shows "Avisos tratados" below the list, built from the list it already reads.

## Resulting behavior

- **Dashboard box:**
  - A GERENTE sees "{n} aviso(s) pedem ação" above the tabs, counting contracts and orders together.
  - Each contract shows its client, its status with the date once, the blocking text, and "Marcar como tratado".
  - Each order shows the chip "Aguardando financeiro há mais de 1 dia útil", the client, "Vendedor: {nome}", the total, and "Abrir", which opens the order.
  - The box is hidden when there are no notices. A FINANCEIRO sees no box and the page does not request notices.
- **Marking a notice:**
  - "Marcar como tratado" asks "Marcar o aviso do contrato {número} como tratado?" in place.
  - "Confirmar" marks the notice, and the contract leaves the box. "Cancelar" closes the question and sends nothing.
  - `AVISO_JA_TRATADO` shows "Este aviso já foi tratado.", and `CONTRATO_SEM_AVISO` shows "Este contrato não tem mais aviso para tratar."; both read the notices again.
  - Any other failure shows "Não foi possível marcar o aviso como tratado. Tente de novo." and keeps the contract.
  - Screen readers hear each action with its contract or order: "Marcar como tratado o aviso do contrato CT-2026-014" and "Abrir o pedido 1042".
- **Menu:**
  - "Contratos e avisos" shows the number of pending notices for the GERENTE, read as "{n} aviso(s) pendente(s)". The phone select shows it as "Contratos e avisos ({n})".
  - There is no number while the notices load or fail, or when there are none. Other roles do not request the notices.
- **Contracts page:** "Avisos tratados" lists "Contrato {número}: tratado por {nome} em {dd/mm/aaaa}", using the Recife day, whatever the filter or page. The block is hidden when no notice has been handled.

## Impact

- **API:**
  - The portal reads `GET /avisos`, calls `POST /contratos/{id}/aviso-tratado`, and requires `avisoTratadoPorNome` in `GET /contratos`.
  - Breaking in both directions: this portal fails to read the contract list from a backend without the field, and the current portal fails with a backend that sends it. This PR and the backend `handle-contract-notices` PR (stacked on IA-04) ship in the same release.
- **Navigation:** for the GERENTE, the menu entry "Contratos e avisos" gains its count, and the app shell requests the notices every minute.
- **Dashboard:**
  - The notices box now reads `GET /avisos` instead of filtering `GET /contratos`.
  - The region is named "Avisos", and the error reads "Não foi possível carregar os avisos.".
  - `contractNoticesQueryOptions` is removed.
- **Rollback:** revert this PR together with the backend PR.

## Validations executed

Run on Node 22 in `C:\dev\web-pta-squad-safira-e03`:

- TDD cycle (unit and page tests): Red failed 34 of 99, Green passed 112 of 112, Refactor passed 112 of 112, and the review fix moved from 1 failing to 52 of 52 (details in `tasks.md`).
- `pnpm exec playwright test e2e/dashboard.spec.ts e2e/contracts.spec.ts` on a fresh build: 24 of 24, with axe in light and dark themes, on desktop and phone.
- `pnpm exec openspec validate handle-contract-notices --strict`: "Change 'handle-contract-notices' is valid".
- `pnpm format:check`: all matched files use Prettier code style.
- `pnpm verify`: typecheck and lint pass; 104 files, 1424 of 1424 tests; OpenSpec 19 of 19; `skills:check` passes.
- `pnpm build`: built with no error.
- `pnpm test:e2e`: 176 of 176, in 8.5 minutes.
- `pnpm test:coverage`: 4 of 1424 failed, all timeouts in `customer-pages.test.tsx`, which this change does not touch.
  - A clean `develop` (6107060) on the same machine fails 7 tests under coverage: those 4, plus one more in `customer-pages.test.tsx`, one in `triage-pages.test.tsx`, and one in `users-page.test.tsx`. So this change adds no failure.
  - A run in parallel with other work timed out in more files, which shows the instrumented suite is load-sensitive.
  - Without coverage (`pnpm verify`) every test passes. The coverage percentages are not printed while a test fails.

## Related artifacts

- Proposal: `openspec/changes/handle-contract-notices/proposal.md`
- Specifications: `openspec/changes/handle-contract-notices/specs/sales-dashboard/spec.md`, `openspec/changes/handle-contract-notices/specs/contracts/spec.md`, `openspec/changes/handle-contract-notices/specs/auth/spec.md`
- Design: `openspec/changes/handle-contract-notices/design.md`
- Tasks: `openspec/changes/handle-contract-notices/tasks.md`
- ADRs: ADR-003 (API data shared by features). Backend: change `handle-contract-notices` and its ADR 0012 in `backend-pta-squad-safira`.

## Usage

Sign in as a GERENTE. The count appears next to "Contratos e avisos", and the box appears on "Painel do comercial". Choose "Marcar como tratado", then "Confirmar". The contract then appears under "Avisos tratados" on the contracts page.

## Implementation notes

- **ADR evaluation: not needed.** The notices are shared by the dashboard and the app shell through one shared module named after the data, which is exactly what ADR-003 decides. The mutation and the box stay inside the dashboard feature, and no new pattern or dependency is introduced.
- A handled contract whose handler name is null (for example, a deleted user) is left out of "Avisos tratados".
- After the question closes, focus returns to the page, as with the triage's "Descartar".
- A refusal message disappears with the box when the next read lists no notice.
