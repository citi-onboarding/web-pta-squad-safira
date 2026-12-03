# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, the `orders` and `customers` deltas, and the design from the FRONT-05 card and the contract of BACK-08 part 1 (PR #37).
- [x] 1.2 Run `pnpm spec:validate` and record the result with the date. 2026-12-03: 8 passed, 0 failed.

## 2. Red

- [x] 2.1 Developer writes unit tests with MSW for every scenario of `specs/orders/spec.md` and `specs/customers/spec.md`: the eight answers of the submission and the 200 of an order already sent, the failure without a code, the time limit, the price dialog, the polling and the 3 minutes, the locked items (counting that no `PUT` is sent while sending or after a send error), the order page, the role access, and the unbilled orders line.
- [x] 2.2 Developer adds the MSW handler for `/pedidos/:id/enviar` and writes `e2e/order-submission.spec.ts`: the happy path ending on the order page with the ERP number, and the send error with "Tentar de novo"; desktop and 390 px, axe.
- [x] 2.3 Run the tests and confirm that they fail for the expected reason; record the result. 2026-12-03, Node 22.23: typecheck and lint pass with `Not implemented` skeletons (`submitOrder`, `OrderDetail`) and the contract types (the submission refusals, and `pedidosNaoFaturadosCentavos` in both credit schemas). `pnpm exec vitest run`: 58 failed, 522 passed. The failures are `Not implemented` (11), screen texts and controls not found (the sending state, each outcome, the price dialog, the order page, "Ver pedido", the unbilled orders line), the editor not going to `/pedidos/<id>`, `/pedidos/<id>` not routed, and the sales manager still denied on `/pedidos/<id>`. The new tests that pass are rules that already hold and must keep holding (finance and the administrator denied on `/pedidos/<id>`, the salesperson allowed). `playwright test e2e/order-submission.spec.ts`: 4 failed, waiting for the order page or the send error message.

## 3. Green

- [x] 3.1 Implement the submission schemas, `api/submit-order.ts`, and the polling query options.
- [x] 3.2 Implement the send button, the outcome messages, the price dialog, and the locked items in the order screen.
- [x] 3.3 Implement `/pedidos/:id`, its role access, and the unbilled orders line in the profile and the order box.
- [x] 3.4 Run the tests until they pass; record the result. 2026-12-03, Node 22.23: typecheck and lint clean; `pnpm exec vitest run` 67 files, 580 tests passed; `playwright test` 83 passed, including the 4 of `e2e/order-submission.spec.ts` (axe with no violations and no horizontal scroll, desktop and 390 px). The saving effect of FRONT-04 was not changed: the lock disables the fields, so no change reaches it.

## 4. Refactor

- [x] 4.1 Review names, duplication, and the components against `DESIGN.md`; run the tests again. 2026-12-03: the submission hook now gives the price dialog its refusal (`pricesChanged`), instead of the order screen and the order page choosing it each; "Enviar ao ERP" moved to `order-messages.ts` with the other texts. Against `DESIGN.md`: red (Pitanga) only on the refusals and the send error, the sending state and the notices as information, the disabled send button always with its reason, and only shared components and semantic tokens. Typecheck and lint clean; `pnpm exec vitest run` 67 files, 580 tests passed.

## 5. Consolidation

- [x] 5.0 Compare the submission schemas with PR #37 before the pull request. 2026-12-03: commit `f3346e0` lets `PRECOS_MUDARAM` list no item (confirmed total out of date); the spec and design were updated first, and Red ("explains a confirmed total out of date when no price changed" and "accepts a price change with no item": 2 failed, 36 passed) came before Green (38 passed). Commit `393e2a2` answers a repeated send of an order already sent with 200; the squad manager confirmed it, so `JA_ENVIADO` left the spec, the tests, and the code, and a test shows the 200 of an order already sent on the order page.
- [x] 5.1 Write `docs/changes/add-order-submission-states.md` from `docs/templates/change.md`, citing the test of each checklist item, and evaluate whether an ADR is needed.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`, and record the results with the date. 2026-12-03, Node 22.23: `pnpm format:check` passed; `pnpm verify` passed (67 test files, 581 tests, typecheck, lint, `openspec validate --all --strict` 8/8, skills check); `pnpm test:coverage` 581 passed, 98.05% statements, 94.03% branches, 97.02% functions, 98.01% lines; `pnpm test:e2e` 83 passed; `pnpm build` passed (Vite's chunk-size warning).
- [ ] 5.3 Send a real order with the local back end once BACK-08 part 2 is merged, or record that it is pending.

## 6. Review before the pull request

- [x] 6.1 Run `citi-review-change` and `/code-review` once each (Claude Code, 2026-12-03) and check every finding against the code.
- [x] 6.2 Fix the confirmed findings, spec first, then a failing test, then the code. Spec and design: a send whose re-read also fails says it could not be confirmed and offers "Tentar de novo"; one request per double click; "Enviando…" in the phone bar; "Enviar ao ERP" disabled in `ERRO_DE_ENVIO` with its reason; the success notice shown once; one navigation when a retry answer and the status change arrive together; the 3 minutes counted by date. Red: 4 failed, 126 passed (`src/features/orders` and the route tests); the double click and the single navigation passed then, and the navigation test failed later under coverage (2 navigations), which confirmed that finding. Green: a failed re-read no longer puts the order query in error (it replaced the screen with the load error), a ref guards the submission and the navigation, the order page drops the notice from the address after reading it, and the remaining texts moved to `order-messages.ts`; the price table keys its rows by position and name, and `SubmissionOutcome` moved to `types/submission.ts`.
- [x] 6.3 Run the gates again. 2026-12-03, Node 22.23: `pnpm format:check` passed; `pnpm verify` passed (67 test files, 585 tests, typecheck, lint, `openspec validate --all --strict` 8/8, skills check); `pnpm test:coverage` 585 passed, 98.12% statements, 94% branches, 97.05% functions, 98.08% lines; `pnpm test:e2e` 83 passed; `pnpm build` passed.
- [x] 6.5 Second `/code-review` (2026-12-03, PR #21): leaving the screen while a send runs, `JA_EM_ENVIO` with the order not read again, a refusal followed by an order already sent, an outcome kept after the order changed, a poll overwriting the newer read, the notice carried to another order, a strict credit refusal, the duplicated submission wiring, and the price table keys. Spec updated, 6 Red tests on the original code, Green with the fixes. The 3 minutes count by the server's clock, from the `Date` header the API now exposes (backend branch `fix/exposeServerDate`). Gates, 2026-12-03, Node 22.22: `pnpm format:check` passed; `pnpm verify` passed (593 tests, `openspec validate --all --strict` 8/8); `pnpm test:coverage` 593 passed, 98.16% statements, 93.95% branches, 97.35% functions, 98.13% lines; `pnpm build` passed. One test of `order-editor.test.tsx` fails now and then under load, a different one each run, on this branch before these fixes too.
- [x] 6.4 Findings not changed: the "− Pedidos enviados não faturados" line stays above "Limite disponível", as the card asks (the developer decided on 2026-12-03 to follow the card); the price change item has no product code (a BACK-08 contract matter); task 5.3 stays pending until BACK-08 part 2.

## 7. BACK-08 contract update (PR #37, commit `a971c60`)

- [x] 7.1 Update the proposal, the `orders` delta, and the design: `totalConfirmadoCentavos` in every submission, the 200 checked as `OrderSubmitted`, `PRECOS_NAO_CONFERIDOS`, `PRODUTO_INDISPONIVEL` with "Remover" in the message, `PEDIDO_SEM_ITENS`, `ENVIO_NAO_PERMITIDO`, `JA_EM_ENVIO` only for `ENVIANDO`, and `CREDITO_NAO_CONFERIDO` for a time limit before the ERP create call. Run `pnpm spec:validate`. 2026-12-03: 8 passed, 0 failed.
- [ ] 7.2 Red: unit tests with MSW for each new or changed scenario, and the MSW handler of `/pedidos/:id/enviar` updated to require `totalConfirmadoCentavos`; run them and record that they fail for the expected reason.
- [ ] 7.3 Green: schemas in `types/orders.ts`, the body in `api/submit-order.ts` and the submission hook, the messages in `types/order-messages.ts`, and the unavailable products list in the submission banner; run the tests until they pass.
- [ ] 7.4 Refactor: names, duplication, and `DESIGN.md` (red only on refusals, the "Remover" buttons with touch size at 390 px); run the tests again.
- [ ] 7.5 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`; update `docs/changes/add-order-submission-states.md` and record the results with the date.
