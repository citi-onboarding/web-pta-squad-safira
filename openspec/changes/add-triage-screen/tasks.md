## 1. SDD

- [x] 1.1 Read the task, the IA-02 and IA-03 contracts on backend `develop` (`9209252`), ADR 0004, ADR-003, and the order screen, and write the proposal, the `triage` spec, the `customers` delta, and the design.
- [x] 1.2 Run `openspec validate add-triage-screen --strict`.

## 2. Red

- [x] 2.1 Write the tests before any production code, one per scenario of the spec:
  - the contract and the API client: `FormData`, `download`, and the triage schemas;
  - access by role and `/triagem/:id`;
  - the upload: limits, `clienteId`, the waiting text, and each error;
  - the result with each classification, the steps, the document area, and its states;
  - the unread document;
  - the client by CNPJ, indicated, chosen among candidates, and searched;
  - the observations;
  - each item status, the roll conversion, the confirmed sum, removing and undoing an item, and the quantity check;
  - no usable items;
  - each reason of the disabled button;
  - confirming and each confirmation error;
  - discarding, and the finished states;
  - the notice on the order screen;
  - the `customers` profile link.
- [x] 2.2 Run the new tests and confirm they fail for the expected reason. Result, 09/12:
  - `create-client.test.ts`: the 3 new tests fail, because a `FormData` body is turned into JSON and `download` does not exist.
  - `triage-api.test.ts` and `order-review.test.ts`: they fail to load, because the triage modules do not exist yet.
  - `triage-pages.test.tsx`: 60 of 61 fail, because `/triagem` is the placeholder and `/triagem/:id` has no page. The one that passes checks that the order screen shows no notice when opened directly, and it guards that behavior.

## 3. Green

- [x] 3.1 Accept `FormData` and add `download` to the API client.
- [x] 3.2 Move the product catalog and search to `src/shared/lib`, keeping the order tests green.
- [x] 3.3 Add the `triage` feature: types, API, queries, and components.
- [x] 3.4 Add the routes, the role access, the notice on the order screen, and the MSW defaults.
- [x] 3.5 Run the narrow tests until they pass, then typecheck and lint. Result, 09/12:
  - The triage tests pass: 62 unit and 61 page tests. The status chip tests pass 42 of 42, including the four item chips; their test was written first and failed for the expected reason.
  - Typecheck and lint are clean.
  - The full suite passes 1208 of 1210. The 2 failures are the known timing tests of `customer-pages.test.tsx`.
  - In jsdom, a `File` sent through MSW loses its name ("blob"), so the tests that go through MSW check its type. The unit test with a fake client checks the `File` itself.

## 4. Refactor

- [x] 4.1 Improve names and structure without changing behavior; keep the tests green. Done: the inactive product label uses an explicit rule instead of a property check, with a page test for it. The triage tests pass 124 of 124; typecheck and lint are clean.

## 5. Consolidation

- [x] 5.1 Add `e2e/triage.spec.ts` with axe at desktop and 390 px, in both themes, and the Patrícia flow. Result: 10 passed, with axe on the upload page and the order result, and the flows of an order without CNPJ and of a PDF of four pages. `DESIGN.md` records the four item chips.
- [x] 5.2 Review the local changes with `/citi-code-review` and `/code-review` and fix the findings with tests. `/code-review` raised 9 findings; 8 were fixed with tests (Red dac4587, Green 67f5ecf), and the `ARQUIVO_NAO_GUARDADO` text became a PM question. `/citi-code-review` approved the change and asked for two improvements: ADR-003 now lists the product catalog, and the change summary was written.
- [x] 5.3 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`, one at a time, and record the results. Results are in `docs/changes/add-triage-screen.md`. `pnpm test:e2e` passed 145 of 145. The only failures were the known timing tests of `customer-pages.test.tsx`, a file this change does not touch.
- [x] 5.4 Write `docs/changes/add-triage-screen.md` from the template and evaluate the ADR. ADR-003 was extended with the product catalog; no new ADR.
