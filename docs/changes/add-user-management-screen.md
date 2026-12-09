---
change_id: add-user-management-screen
date: 2026-12-08
status: in-progress
owners: [Luana Allatta Guerra]
tags: [users, administrator]
related_adrs: []
openspec_change: openspec/changes/add-user-management-screen/
---

# User management screen (FRONT-12)

## Objective

Let the administrator create and maintain every portal account from the screen (US-001), with each salesperson linked to the ERP salesperson that defines the portfolio. Until now `/usuarios` was a placeholder and accounts could only be created by calling the API by hand, which blocked homologation (QA-01).

## Change made

- A new `users` feature:
  - The schemas are copied from `openapi.json` of the back end PR #57 (commit `9a791c6`), unchanged on `develop` at `9dc7962` after PR #57 and #59.
  - API calls for listing, creating, changing, and resetting a password, plus the ERP salespeople list.
  - Queries with the keys `["users", "list"]` and `["users", "erp-salespeople"]`. Every successful save invalidates `["users"]`.
  - The list, the user form with its deactivation step, and the reset password form.
  - `useUserForm`, which holds the checks, the confirmation step, the send, and the message chosen by `codigo`.
- `/usuarios` (`users-page.tsx`) replaces the placeholder. The list is split into pages of 25 in the browser, because `GET /users` has no pages.
- `SelectOption` in the shared `SelectField` gained an optional `disabled`, used for ERP salespeople already linked to someone else.
- `RemoteContent` (`src/shared/components/ui/remote-content.tsx`) holds the loading and error-with-retry states that `/sync` and `/usuarios` repeated.
- An edit that saves a role other than Vendedor sends `codigoVendedor: null`, which frees the ERP name. That is how the administrator frees the name of an inactive salesperson.
- After a successful save, the form state is discarded and the mutation is reset with `gcTime: 0`, so no password stays in the query client.
- MSW answers `GET /users` and `GET /users/vendedores-erp` with empty lists by default.

## Resulting behavior

- The administrator opens "Usuários" and sees "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira." and the users with Nome, E-mail, Papel, Vendedor no ERP ("—" when there is none), Situação (Ativo or Inativo), and the actions "Editar" and "Redefinir senha".
- Pages of 25 with the page in the address (`/usuarios?pagina=2`); a page past the last moves the address to the last page. Loading, error with "Tentar de novo", and "Nenhum usuário cadastrado ainda." states. At 390 px each user is a card.
- "Cadastrar usuário" opens the form with Nome, E-mail, Papel, and Senha inicial (at least 8 characters).
  - For Vendedor it adds "Vendedor no ERP". Names already linked are unavailable and read "ligado a {nome}, {papel}" or "ligado a {nome}, {papel}, inativo". While the names load, the field shows the chosen name; while they load or cannot load, "Cadastrar" or "Salvar" is unavailable. A name the ERP no longer lists reads "{nome} (não está mais no ERP)".
  - Any role can be created, including another administrator.
- "Editar {nome}" changes the name, role, ERP salesperson, and situation. Saving an active user as Inativo first asks "Desativar {nome}?" with "A pessoa perde o acesso ao portal.", "Desativar", and "Voltar".
- An administrator who changes their own account sees it at once: the session is read again, another role goes to its initial page, and deactivating their own account signs them out, cookie included, and goes to the sign-in page.
- "Redefinir senha de {nome}" sets a new password of at least 8 characters and shows "A pessoa passa a entrar só com a nova senha.".
- A refusal shows the message of its `codigo`:
  - `EMAIL_JA_CADASTRADO`;
  - `VENDEDOR_JA_LIGADO`;
  - `ULTIMO_ADMINISTRADOR`, for example when trying to deactivate the only active administrator;
  - `VENDEDOR_DESCONHECIDO`;
  - `VENDEDOR_SEM_CODIGO`.

  Any other failure shows a generic retry message.

- VENDEDOR, GERENTE, and FINANCEIRO keep seeing "Você não tem acesso a esta página" at `/usuarios`.

## Impact

- API:
  - Consumes `GET /users`, `POST /users`, `PATCH /users/{id}`, and `POST /users/{id}/redefinir-senha` (BACK-01, already in `develop`).
  - Also consumes `GET /users/vendedores-erp` and the coded errors of BACK-14 (back end PR #57). PR #57 and #59 are on `develop`; the MSW statuses follow `USER_PROBLEM_STATUS`, and the screen answers an unknown body with the generic message.
  - No API change is requested.
- Shared code: `SelectField` options accept `disabled`, and existing selects are unchanged. The role names live once in `src/shared/lib/role-labels.ts`; the header now reads "Administrador" instead of "Administrador (TI)", like the users list. `/sync` uses `RemoteContent` with the same texts and behavior.
- Security: passwords use `type="password"` and `autocomplete="new-password"`. They are never shown after saving, never logged, and never stored outside the open form.
- Behavior to confirm with the PM: changing a salesperson to another role clears the ERP link.
- Conflicts: this branch is stacked on `feat/erpSyncLogScreen` (PR #35). PR #33 also changes `role-access.ts` and `router.tsx`.

## Validations executed

| Command                                                 | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                     | Exit 0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pnpm verify`                                           | Typecheck, lint, `openspec validate --all --strict` (13 passed), and the skills check passed. The tests failed only on timing waits in two files this change does not touch: the first run failed 2 of 839 (`customer-pages.test.tsx` "keeps the field and the list together after the browser back button" and `order-editor.test.tsx` "refuses a 51st line but still sums into an existing one"); the second run failed 1 of 839 (the same `order-editor` test). Both files pass alone (94 of 94), and the other 78 files pass together (745 of 745). |
| `pnpm test:coverage`                                    | Failed on the same pre-existing timing waits: 837 of 839 passed; `customer-pages.test.tsx` "finds a client typed with mistakes, without asking the API again" and the same `order-editor.test.tsx` test failed, so no coverage report was printed. The same `customer-pages` failure happens with coverage on `develop`, as recorded in PR #35.                                                                                                                                                                                                         |
| `pnpm build`                                            | Exit 0 (`tsc` and Vite build; the existing chunk size warning).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `pnpm test:e2e`                                         | 110 passed in 5.4 min, including `e2e/users.spec.ts` (desktop and 390 px, light and dark, axe; registering a salesperson and an administrator, deactivating, and the `ULTIMO_ADMINISTRADOR` refusal). After merging `feat/erpSyncLogScreen`, `e2e/sync.spec.ts` and `e2e/users.spec.ts` passed together, 11 tests in 1.2 min.                                                                                                                                                                                                                           |
| `openspec validate add-user-management-screen --strict` | Valid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

Red, Green, and Refactor evidence is in `tasks.md`: 27 failing tests in Red, 50 passing after Green, and 265 after Refactor.

## Related artifacts

- Proposal: [proposal.md](../../openspec/changes/add-user-management-screen/proposal.md)
- Specification: [users](../../openspec/changes/add-user-management-screen/specs/users/spec.md)
- Design: [design.md](../../openspec/changes/add-user-management-screen/design.md)
- Tasks: [tasks.md](../../openspec/changes/add-user-management-screen/tasks.md)
- ADR: Not applicable. The change adds one feature, one optional property, and one shared list-state component. It is reversible, adds no dependency, and sets no cross-cutting pattern.

## Usage

Sign in as an administrator and choose "Usuários" in the menu, or open `/usuarios`.

## Implementation notes

- Deleting a user, "Último acesso", changing one's own password, and self-registration are out of scope.
- The texts the task does not give are listed in `design.md` ("Interface texts") so the reviewers can change them.
- The schemas follow PR #57 at commit `9a791c6`, unchanged on `develop` at `9dc7962`. If the contract changes, the contract tests in `users-api.test.ts` fail.
