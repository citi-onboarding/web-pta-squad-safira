---
change_id: add-churn-risk-screen
date: 2026-12-09
status: in-progress
owners: [Gabriel, Safira]
tags: [front-end, churn-risk, customers, permissions]
related_adrs: []
openspec_change: openspec/changes/add-churn-risk-screen/
---

# Clients at risk (FRONT-10, S3T05)

## Objective

Show the sales manager, finance and each salesperson the clients at high and medium churn risk of the latest weekly calculation, let the manager and the salesperson record the contact attempt with its result and next action (DistriLux answer to question 20, 08/12/2026), and show the risk in the client profile (US-027, US-004, RN-08, RN-18, RN-20).

## Change made

New feature `src/features/churn-risk` reads `GET /clientes-em-risco` and posts `POST /clientes-em-risco/{riscoId}/contato` with `{ resultado, proximaAcao }`, both validated with Zod against the S3T05 contract (backend PR #48, `948f349`) and its question 20 update (backend PR #62, `94ac0d0`). The page `/clientes-em-risco` lives in `src/app/routes` and keeps the salesperson and segment filters in the address, rendered outside the part that depends on the answer. `useContactRecording` (`lib/`) keeps the state of the single contact flow of the page, the profile and the salesperson's block, and `ContactRecording` renders it: the dialog with "Resultado" and "Próxima ação" (new shared `TextAreaField`), the banner and the focus (new `Modal.onCloseFocus`). `ContactState` is the one rule for the contact state, with a `compact` variant for the block. A recorded contact cancels pending list reads, replaces the item in every cached list and reads again the lists still on their first read; a refusal (409 or 404) invalidates the lists without waiting for them and, in the profile, the profile query. "Só com contato atrasado" (the new shared `CheckboxField`) and the pages of 25 are applied in the browser (`visibleClients`) and kept in the address (`atrasado=1`, `pagina`), never sent to the API. A calculation more than 7 days before today, in Recife days, shows "O cálculo desta semana não rodou. Mostrando o de DD/MM/AAAA.". `CHURN_RISK_PATH` lives in `src/shared/lib/app-paths.ts`. The profile reads the unfiltered list (shared cache, one-minute `staleTime`) and finds the client by id. The list sends its address under its own navigation state key (`src/shared/lib/navigation-origin.ts`), read by the menu and the back link without letter case. The dashboard's high-risk card links to the page. The shared `RiskChip` draws the bands and the late contact without green, yellow or red; `FIGURE` moved to `src/shared/lib/figure.ts`.

## Resulting behavior

- GERENTE, FINANCEIRO and VENDEDOR see "Clientes em risco" in the menu; ADMINISTRADOR gets the access-denied page.
- The page shows the calculation time, the count, and per client: link to the profile, ERP code, salesperson (all-portfolio roles), band, main reason, last purchase ("Sem compras" when none), 12-month revenue, and the contact state.
- High risk without a contact shows "Contato até DD/MM/AAAA" (2 business days, from the API) or the chip "Contato atrasado"; medium risk shows "Sem prazo". A contact recorded on the current calculation shows "Contato em DD/MM/AAAA por {nome}: {resultado}. Próxima ação: {próxima ação}." (only "Contato em DD/MM/AAAA por {nome}" for contacts recorded before the answer); an older contact shows "Último contato em DD/MM/AAAA por {nome}" and keeps "Registrar contato".
- GERENTE and VENDEDOR see "Registrar contato"; FINANCEIRO does not. The dialog asks for the result (Vai voltar a comprar, Sem interesse, Problema com a DistriLux, Não atendeu, Cliente perdido) and the next action (required, up to 500 characters). After recording, the focus goes to the contact text. `CONTATO_JA_REGISTRADO` shows "O contato deste cliente já foi registrado."; `RISCO_DESATUALIZADO` and 404 show "O risco foi recalculado. Atualize a lista."; both read the list again and take the focus. Any other failure keeps the dialog open with what was typed.
- The filters stay, with the focus, while a new filter loads and after a failure; an offline browser shows the loading state, not the failure.
- The band column reads "Faixa". "Só com contato atrasado" lists only the late contacts; the count shows the total after the filters, 25 clients per page, and any filter change goes back to page 1; a page out of range moves to the nearest one.
- After a refusal in the profile, the message and its focus stay even when the profile read again has a low band or no risk.
- In the profile, the contact state appears for a client whose segment changed after the calculation, and the refusal message stays even when the client leaves the list.
- A profile opened from the page keeps "Clientes em risco" marked and "← Clientes em risco" returns to the page with its filters, also from an address in another letter case.
- "Ver lista" on the dashboard card "Clientes em risco alto" opens the page.
- Loading, failure with retry, "not calculated yet", nobody at risk, and nobody with the filters each have their own message.
- At 390 px each client is a card; both themes pass axe, including the dialog with its field errors.

## Impact

Consumes the S3T05 contract and its question 20 update (backend PR #62) without changing them; the backend of both is in `develop`. "Menu by role" is also modified by `add-all-orders-for-managers`, `add-sales-dashboard-screen` and `add-erp-sync-log-screen`: this delta repeats the full requirement with their entries, so archive those first. The `sales-dashboard` delta adds the card link to the requirement of the active change `add-sales-dashboard-screen`. `Modal` gains an optional prop; other modals keep returning the focus to their opener.

## Validations executed

On 2026-12-07, on `94e684d` (first version): `pnpm verify` 826 tests, `pnpm test:e2e` 120 passed.

On 2026-12-09, after the merge of `develop` and the PM reviews of 08/12 and 09/12 (question 20):

- Red: 37 failing tests in the page and API files, 10 in the salesperson's block, the dashboard and the query hook; the late-read test also fails with `cancelQueries` removed.
- `pnpm format:check`: passed.
- `pnpm verify` (typecheck, lint, 1071 Vitest tests, `openspec validate --all --strict` 16/16, skills check): passed.
- `pnpm test:coverage`: 1070 of 1071 passed; the one failure is `order-editor.test.tsx` "refuses a 51st line…" (orders, untouched here), which renders 50 rows and times out under the full coverage load; it passes alone with coverage (48/48) and `pnpm verify` passes it.
- `pnpm build`: passed.
- `pnpm test:e2e`: 150 passed (after updating the finance menu in `e2e/sync.spec.ts`, which came from `develop`).

On 2026-12-09, PM review of 09/12 (third round) and the rest of the S3T05 card, Node 22.23.2:

- Red: 22 failing tests and 2 files that could not load their new modules (`role-access.test.ts`, `contact-recording.test.tsx`); 4 e2e tests failed.
- `pnpm format:check`: passed.
- `pnpm verify` (typecheck, lint, 94 files and 1106 Vitest tests, `openspec validate --all --strict` 16/16, skills check): passed.
- `pnpm test:coverage`: not passing. 3 pre-existing failures in `src/app/routes/customer-pages.test.tsx` ("finds a client typed with mistakes, without asking the API again", "keeps a term typed just before a page change", "keeps the field and the list together after the browser back button"), caused by a race in the client search (`src/features/customers/components/customer-search.tsx`): when the address of the 300 ms debounced search arrives after another key, the field takes it as an outside change and drops the key (`?busca=cnstru` instead of `constru`). The first of them already failed under coverage before this round. The fix goes in a separate pull request from `develop` (decision of 09/12/2026). The other 1103 tests pass under coverage; the percentages are not printed while a test fails.
- `pnpm build`: passed.
- `pnpm test:e2e`: 153 passed.
- `order-editor.test.tsx` "refuses a 51st line…" (item 18): its 1 s wait for the search results expired while 50 rows re-rendered on each key; the term is now pasted and the wait is 5 s, with the same checks (3 of 3 runs under coverage, 4.7 to 7.7 s). The contact dialog tests paste the next action for the same reason.

## Related artifacts

- Proposal: `openspec/changes/add-churn-risk-screen/proposal.md`
- Specs: `openspec/changes/add-churn-risk-screen/specs/`
- Design: `openspec/changes/add-churn-risk-screen/design.md`
- Tasks: `openspec/changes/add-churn-risk-screen/tasks.md`
- Salesperson's block: `openspec/changes/add-seller-churn-risk-block/`
- ADR: Not applicable (a local, reversible screen).

## Usage

Sign in as the sales manager, finance or a salesperson and choose "Clientes em risco" in the menu, or open `/clientes-em-risco?vendedor=<código>&segmento=<segmento>`. The manager also gets there from "Ver lista" on the dashboard card "Clientes em risco alto".

## Implementation notes

- "Current contact" is decided on the client: `contato.em >= calculadoEm` of the item. The server still refuses a second record with `CONTATO_JA_REGISTRADO`.
- The deadline (2 business days, no holidays) is computed by the backend (question 20); whether Pernambuco holidays count is still open with DistriLux. The page only shows the dates the API sends.
- The five results are a provisional PM decision recorded with DistriLux; changing them is the enum in `types/churn-risk.ts` and `OUTCOME_LABELS`.
- From the S3T05 card text, done after the PM review of 09/12/2026: the filter "Só com contato atrasado" (`?atrasado=1`, in the browser only), the warning for a calculation older than 7 days, and 25 clients per page (`?pagina=`, in the browser). The address stays `/clientes-em-risco` by PM decision; the card still says `/risco`.
- The profile keeps a single navigation origin; a double origin (for example "Clientes em risco" and then the dashboard) is left for another task.
