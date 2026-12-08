## 1. SDD

- [x] 1.1 Read the task, `DESIGN.md`, the shared components, and the users contract of `openapi.json` (PR #57, commit `9a791c6`).
- [x] 1.2 Write the proposal, the `users` delta, the design, and these tasks. Run `openspec validate add-user-management-screen --strict`.

## 2. Red

- [x] 2.1 Developer writes the tests before production code: `select-field.test.tsx` (unavailable option); `users` tests with MSW for the API calls and schemas, the list (columns, role names, "—", situation, cards), the pages and states, registration of each role (salesperson with and without an ERP salesperson, administrator), linked names, validation messages, each error code, editing, deactivation with confirmation, password reset, and that a password is not kept; and the `/usuarios` page test (title, text, address pages, denied roles).
- [x] 2.2 Run the narrow tests and confirm they fail for the missing behavior.
  - `pnpm exec vitest run src/shared/components/ui/__tests__/select-field.test.tsx src/features/users src/app/routes/users-page.test.tsx`: 3 files failed with 27 failing tests. The `users` API suite failed to resolve `../api/list-users`; the select did not disable an option; the page had no title text, list, "Cadastrar usuário", "Editar", or "Redefinir senha". The three tests that deny `/usuarios` to other roles passed already, because the route was restricted before this change.

## 3. Green

- [x] 3.1 Add `disabled` options to `SelectField`.
- [x] 3.2 Add the `users` feature: types and messages, API calls, queries and mutations, list, user form, reset password form.
- [x] 3.3 Replace the `/usuarios` placeholder and add the MSW handlers for the users routes.
- [x] 3.4 Run the narrow tests until they pass.
  - The first run passed 45 of 50. Five page tests looked for the row buttons in the whole screen, where the table and the phone cards both render them in jsdom; they now look in the table. One test checked the list while the dialog was open, when the page behind it is hidden from assistive technologies; it now closes the dialog with "Cancelar" first. No expected behavior changed.
  - `pnpm exec vitest run src/app/routes/users-page.test.tsx src/features/users src/shared/components/ui/__tests__/select-field.test.tsx` passed 50 tests. `pnpm exec tsc --noEmit` and `pnpm lint` passed after removing an unused test counter.

## 4. Refactor

- [x] 4.1 Improve names and structure without changing behavior, moving what the sync and users lists share to `src/shared`; keep the tests green.
  - `RemoteContent` (`src/shared/components/ui/remote-content.tsx`, with tests) holds the loading and error-with-retry states that `/sync` and `/usuarios` repeated. `useUserForm` (`users/queries/use-user-form.ts`) holds the checks, the deactivation step, the send, and the code messages, so `user-form.tsx` only renders. The mutations moved to `users/queries/user-mutations.ts`.
  - `pnpm exec tsc --noEmit` and `pnpm lint` passed. `pnpm exec vitest run src/shared src/features/users src/features/erp-sync src/app/routes/users-page.test.tsx src/app/routes/sync-page.test.tsx` passed 265 tests in 38 files.

## 5. Consolidation

- [x] 5.1 Add `e2e/users.spec.ts` with axe at desktop and 390 px, in both themes.
- [x] 5.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`. Record the results.
  - Results are recorded in `docs/changes/add-user-management-screen.md`. The only failures are pre-existing timing waits in `customer-pages.test.tsx` and `order-editor.test.tsx`, which this change does not touch and which pass alone.
- [x] 5.3 Write `docs/changes/add-user-management-screen.md` from the template and evaluate the ADR.
  - No ADR: one feature, one optional select property, and one shared list-state component; reversible and without a cross-cutting pattern.

## 6. Review fixes

- [x] 6.1 Red: tests for the code review findings on the "Vendedor no ERP" field and for two requirements without a direct test.
  - `pnpm exec vitest run src/app/routes/users-page.test.tsx`: 4 failed, 31 passed.
    - "shows why it does not send when the ERP salespeople failed to load": the field hid "Escolha o vendedor do ERP." under the load failure.
    - "keeps the loaded ERP salespeople when reading them again fails": a failed read replaced the loaded select with the load failure.
    - "shows the current ERP salesperson while the list loads" and "shows and keeps the current ERP salesperson when the ERP list omits it": the select showed no value while the form kept the old name.
  - "reads the ERP salespeople again after a save" and "keeps no password in the portal after a registration closes, sent or refused" (plus the same check after a reset) passed already: they cover existing behavior that had no direct test.
- [x] 6.2 Green: fix the field.
  - The load failure shows only while no names were loaded, and it shows the field message under "Tentar de novo". The chosen name stays an option while the list loads or when the ERP no longer lists it.
  - `pnpm exec vitest run src/app/routes/users-page.test.tsx src/features/users src/shared src/features/erp-sync src/app/routes/sync-page.test.tsx` passed 272 tests in 38 files; `pnpm exec tsc --noEmit` and `pnpm lint` passed.
- [ ] 6.3 Refactor: align `design.md` with the reset (it changes no list, so it invalidates nothing) and the test names with what they check.
