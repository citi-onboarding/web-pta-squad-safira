## 1. SDD

- [x] 1.1 Review proposal, delta specs, design, and tasks with the developer

## 2. Red

- [x] 2.1 Developer writes the unit tests: shared message, profile and order schemas, `CONTRATO_VENCIDO` refusal
- [x] 2.2 Developer writes the screen tests: profile, order screen, order page, submission banner
- [x] 2.3 Developer writes the Playwright + axe test (desktop and 390 px)
- [x] 2.4 Run the tests and confirm they fail on the assertions

## 3. Green

- [x] 3.1 Add the shared message and the `contratoVencidoEm` fields and refusal to the schemas; update fixtures
- [x] 3.2 Show the warning on the profile
- [x] 3.3 Show the warning on the order screen and page, and disable sending with the reason
- [x] 3.4 Handle the `CONTRATO_VENCIDO` refusal with a single warning
- [x] 3.5 Run the task's tests

## 4. Refactor

- [x] 4.1 Remove duplication without changing behavior and keep the tests green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (includes typecheck), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`
- [x] 5.2 Run `openspec validate block-expired-contract-orders --strict`
- [x] 5.3 Write `docs/changes/block-expired-contract-orders.md` with the provisional choices and update the index
