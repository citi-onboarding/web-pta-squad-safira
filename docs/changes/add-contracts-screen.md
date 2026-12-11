---
change_id: add-contracts-screen
date: 2026-12-09
status: in-progress
owners: [Luana Allatta Guerra]
tags: [contracts, notices, review-form, clients]
related_adrs: [ADR-003]
openspec_change: openspec/changes/add-contracts-screen/
---

# Contracts list and review form (FRONT-09)

## Objective

Show the sales manager every supply contract with the status of its notice deadline, so no contract ends without notice. Also give the triage (IA-04) a form to review and save a contract read from its PDF (S3T09).

## Change made

- New feature `src/features/contracts`:
  - strict Zod schemas copied from `openapi.json` of the backend, develop 088715e (`ContractList`, `ContractListItem`, `ContractDetail`, `CreateContract`, the 400/409/422 problems);
  - `GET /contratos` and `POST /contratos`, with the query key `["contracts", "list"]`;
  - the list with its status filter;
  - `ContractReviewForm`, which takes its initial values through props;
  - the deadline preview (`lib/notice-deadline-preview.ts`);
  - the save problem chosen by `codigo`.
- `src/app/routes/contracts-page.tsx` composes `/contratos`. The status and the page live in the address (`?situacao=AVISAR&pagina=2`), and the portal filters and pages the one list it reads.
- The client portfolio (`GET /clientes`) and the client search move from `features/customers` to `src/shared/lib/client-portfolio.ts` and `src/shared/lib/client-search.ts`, so the form searches clients like the client list does (ADR-003). The client list behaves the same.
- `StatusChip` gains the four contract statuses. The screen passes the text, so "Avisar" can carry its date. Each status has its own icon and look, all blue and none red. `DESIGN.md` records them.
- The GERENTE menu gets "Contratos e avisos" right after "Painel do comercial", as in the prototype.
- `GET /contratos` is read through `src/shared/lib/contract-list.ts` by the contracts page and the dashboard's notices, under one key (`["contracts", "list"]`), following ADR-003. The dashboard's own copy and `features/contracts/api/list-contracts.ts` are gone.
- The default MSW handlers answer `POST /contratos` with 404.

## Resulting behavior

- The list:
  - The GERENTE opens "Contratos e avisos" and sees "Contratos de fornecimento" in the server's order: nearest notice deadline first.
  - Columns: Cliente (name and code), Contrato (number and the tags "com aditivo", "renov. automática", "avisa {n} dias antes"), Fim da vigência, Aviso prévio ("{n} dias" or "1 dia"), Data limite de aviso, and Situação.
  - Situação comes from the server: "Em dia", "Avisar até {data}", "Prazo de aviso vencido", or "Vencido". The blocking text sits beside every status except Em dia.
  - The "Situação" filter shows the server's counts ("Avisar (2)") and keeps the status in the address. An unknown status shows every contract.
  - Pages hold 25 contracts. A page past the last moves the address to the last page. After a page change the focus goes to "Página X de Y.".
  - States: loading, error with "Tentar de novo", "Nenhum contrato cadastrado.", and "Nenhum contrato nesta situação.". The page also shows the legend and "+ Cadastrar contrato pela triagem", which leads to `/triagem`.
  - On a 390 px screen each contract is a card.
- Access: VENDEDOR, FINANCEIRO, and ADMINISTRADOR see "Você não tem acesso a esta página", and the portal does not ask for the contracts.
- The review form:
  - Every field has its initial value, with dates as dd/mm/aaaa. A date that is not `AAAA-MM-DD` shows as it came.
  - Under each field the form shows "Do contrato: {trecho}" when the initial values bring one.
  - The client is searched by name, code, or CNPJ, with at most 8 matches.
  - The lead time starts at 30, refuses less than 30, and reads "O portal avisa a gerente {n} dias antes da data limite.".
  - The deadline preview follows the edits and explains automatic renewal.
  - The form checks every field, including a notice deadline before the year 1, and sends nothing while a message is shown. The focus goes to the first wrong field.
  - "Confirmar e salvar contrato" sends the body without `dataLimiteAviso` and without empty optional fields. Then it reads the contracts again and opens the list with the server's deadline.
  - Save errors are chosen by `codigo`:
    - an existing number is marked on Número;
    - the client and the PDF not found show in a banner, and a client not found is also cleared and marked;
    - a 400 on `fim` or `avisoPrevioDias` is marked on Fim da vigência;
    - anything else shows the general message.
  - "Descartar" asks on the screen before going back to the list.

## Impact

- The change reads `GET /contratos` and `POST /contratos` and adds no backend route. It needs backend #62 (develop 088715e).
- Nothing in the app opens the review form yet. IA-04 opens it from the triage with the values read from the PDF.
- `role-access.ts` and `StatusChip` are also changed by S3T05 (#33) and S3T08 (#35). The second to merge keeps every entry.
- `src/shared/lib` now holds an API call (ADR-003).
- The dashboard's notices read the contracts list key with their own 60 s refresh and a `select`; saving a contract invalidates `["contracts"]`, so the notices follow.

## Validations executed

2026-12-09, Node 22.23.5:

- Red (a6021e2): 7 test files failed for the expected reasons:
  - the contracts modules did not exist;
  - `StatusChip` had no contract status;
  - the GERENTE menu had no "Contratos e avisos".
- Green (a4678fb): the contracts, auth, and customers tests passed; typecheck and lint were clean. The full suite passed 922 of 924. The 2 failures are timing tests in `customer-pages.test.tsx` that also fail on a clean develop and pass alone (46 of 46).
- Refactor (1050a51): 474 narrow tests passed.
- Review fixes:
  - 187b406 adds 5 tests for code that already existed. Breaking the 8-match limit and the focus made 2 of them fail.
  - 59c6a0a: Red had 8 failures; Green passed 124 tests.
- `pnpm format:check`: passed.
- `pnpm verify`: typecheck and lint passed. Tests passed 937 of 938; the one failure is the same `customer-pages.test.tsx` timing test ("goes back to the first page with a new term"). Because the tests failed, `verify` stopped before its last two steps, so they were run on their own:
  - `pnpm spec:validate`: 13 of 13;
  - `pnpm skills:check`: passed.
- `pnpm test:coverage`: 933 of 938 passed. The 5 failures are the known timing tests:
  - "refuses a 51st line" of `order-editor.test.tsx`;
  - 4 tests of `customer-pages.test.tsx`.

  No coverage table is printed when a test fails.

- `pnpm build`: passed.
- `pnpm test:e2e`: 124 passed, including `e2e/contracts.spec.ts` (9 tests: axe at desktop and 390 px, light and dark, the Avisar filter, and the menu-to-triage flow). The first run failed 1 test: `sign-in.spec.ts` still listed the old manager menu. Updated in this change.
- `openspec validate add-contracts-screen --strict`: valid.

After merging develop with #35 and #36 (9b6aafa):

- Conflicts in `router.tsx` (the `/fila` redirect stays, and `/contratos` is added) and in `StatusChip`. With a label, the chip now looks for a contract status, then a sync result, then shows an unknown code as informative. The status chip tests pass 37 of 37.
- `pnpm format:check`: passed. Typecheck and lint: clean.
- `pnpm verify` tests: 1064 of 1069. The 5 failures are the known timing tests, and both files pass alone: `order-editor.test.tsx` 48 of 48 and `customer-pages.test.tsx` 46 of 46.
- `pnpm spec:validate`: 15 of 15. `pnpm skills:check`: passed.
- e2e for `contracts`, `sign-in`, and `sync`: 24 passed.
- CI on the pull request: passed.

## Related artifacts

- Proposal: `openspec/changes/add-contracts-screen/proposal.md`
- Specifications: `openspec/changes/add-contracts-screen/specs/contracts/spec.md`, `openspec/changes/add-contracts-screen/specs/auth/spec.md`
- Design: `openspec/changes/add-contracts-screen/design.md`
- Tasks: `openspec/changes/add-contracts-screen/tasks.md`
- ADR: [ADR-003](../adr/ADR-003-api-data-shared-by-features.md), API data that more than one feature reads lives in `src/shared/lib`.

## Usage

- Sign in as the sales manager and open "Contratos e avisos". A link such as `/contratos?situacao=AVISAR` opens one status.
- To review a contract (IA-04), render `<ContractReviewForm client={useAuthApiClient()} initialValues={...} />` in an `src/app` route. Pass the API shapes, plus `arquivo`, the optional `documentoId`, and the `trechos` per field.

## Implementation notes

- `avisoTratadoEm` is `null` in the contract today; the shared schema also accepts a time, so the list keeps loading when E03 fills it in.
- PM review of 09/12: the manager menu order, the one read of `GET /contratos`, `avisoTratadoEm`, the client search that keeps a portfolio already read after a failed reload and explains a portfolio too large to search, and the portfolio read again after `CLIENTE_NAO_ENCONTRADO`.
- The portfolio and search tests stay in `features/customers/__tests__`, beside the 122-client test data they use.
- Out of scope: "Marcar como tratado" and the menu count (E03), and opening the form from the triage (IA-04).
