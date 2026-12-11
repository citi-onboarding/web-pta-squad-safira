# Tasks

## 1. SDD

- [x] 1.1 Write the proposal, specification, design, and tasks.

## 2. Red

- [x] 2.1 Developer writes unit, component, and route tests, and the Playwright + axe test; run them and see them fail.

## 3. Green

- [x] 3.1 Add the coverage schema, the session property, and the profile read after sign-in.
- [x] 3.2 Build the "Substituições" screen, route, and menu entry.
- [x] 3.3 Show the notice and the label.

## 4. Refactor

- [x] 4.1 Review duplication and states, and run the tests again.

## 5. Consolidation

- [x] 5.1 Write `docs/changes/add-vacation-substitute-screen.md`.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, and `openspec validate --all --strict`.

## 6. Substitutions without effect (PM, 11/12)

- [x] 6.1 Specify "Sem efeito" with its reason, from backend #74.
- [x] 6.2 Red: schema, route, and Playwright tests of `SEM_EFEITO` and `motivoSemEfeito`; run them and see them fail.
- [x] 6.3 Green: accept the value and the field, and show the label and the reason.
- [x] 6.4 Run the gates.
- [x] 6.5 Follow-ups from #49: the e2e order of the substitute scenario gets `cliente.contratoVencidoEm` (the order page refused the answer, so "Carteira de {nome}" never showed); the API test rejects an unknown reason and a missing `motivoSemEfeito`; the e2e checks that "Encerrar" stays on a substitution without effect; the change summary is updated.
