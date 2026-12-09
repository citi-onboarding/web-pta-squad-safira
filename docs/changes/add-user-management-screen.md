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
- An edit sends only the fields the administrator changed, so it never undoes another administrator's change to an untouched field; with no change, "Salvar" closes the form without a request. Saving a role other than Vendedor for a linked user sends `codigoVendedor: null`, which frees the ERP name. That is how the administrator frees the name of an inactive salesperson.
- `UserForm` is the only reader of the ERP salespeople and gives them to `ErpSalespersonField`. `useUpdateUser(client)` takes the id with the changes. `RemoteContent` shows the error only for a failed query that is not fetching.
- After a successful save, the form state is discarded and the mutation is reset with `gcTime: 0`, so no password stays in the query client.
- MSW answers `GET /users` and `GET /users/vendedores-erp` with empty lists by default.

## Resulting behavior

- The administrator opens "Usuários" and sees "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira." and the users with Nome, E-mail, Papel, Vendedor no ERP ("—" when there is none), Situação (Ativo or Inativo), and the actions "Editar" and "Redefinir senha".
- Pages of 25 with the page in the address (`/usuarios?pagina=2`); a page past the last moves the address to the last page. Loading, error with "Tentar de novo", and "Nenhum usuário cadastrado ainda." states. At 390 px each user is a card.
- "Cadastrar usuário" opens the form with Nome, E-mail, Papel, and Senha inicial (at least 8 characters).
  - For Vendedor it adds "Vendedor no ERP". Names already linked are unavailable and read "ligado a {nome}, {papel}" or "ligado a {nome}, {papel}, inativo". While the names load, the field shows the chosen name; while they load or cannot load, "Cadastrar" or "Salvar" is unavailable. A name the ERP no longer lists reads "{nome} (não está mais no ERP)".
  - Any role can be created, including another administrator.
- "Editar {nome}" changes the name, role, ERP salesperson, and situation. Saving an active user as Inativo first asks "Desativar {nome}?" with "A pessoa perde o acesso ao portal.", "Desativar", and "Voltar".
- An administrator who changes their own account sees it at once: the session is read again, another role goes to its initial page, another role also forgets the users and the ERP salespeople without reading them again, and deactivating their own account signs them out, cookie included, and goes to the sign-in page once the server confirms. If the sign-out fails, the page says "Sua conta foi desativada, mas não foi possível sair do portal. Tente de novo." and offers "Tentar de novo".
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
- Shared code: `SelectField` options accept `disabled`, and existing selects are unchanged. The roles (`roleSchema`, `Role`, and `ROLE_LABELS` as `Record<Role, string>`) live once in `src/shared/lib/roles.ts`, read by the session and the users schemas; the header now reads "Administrador" instead of "Administrador (TI)", like the users list. `/sync` uses `RemoteContent` with the same texts and behavior.
- Security: passwords use `type="password"` and `autocomplete="new-password"`. They are never shown after saving, never logged, and never stored outside the open form.
- Behavior to confirm with the PM: changing a salesperson to another role clears the ERP link.
- Conflicts: this branch is stacked on `feat/erpSyncLogScreen` (PR #35). PR #33 also changes `role-access.ts` and `router.tsx`.

## Validations executed

Run after the second PM review fixes, one gate at a time. The first full run, on commit `899e63a`, found two problems in this pull request, both fixed before the second run on commit `4e8f966`: the sync e2e read the request list before page 2 was asked (a race in the test, fixed in #35), and "reads the ERP salespeople again after a save" passed the 5 s test limit under the full suite.

| Command                                                                  | Result                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                      | Exit 0.                                                                                                                                                                                                                                                                                                                       |
| `pnpm typecheck`, `pnpm lint`, `pnpm spec:validate`, `pnpm skills:check` | Passed; OpenSpec 14 of 14.                                                                                                                                                                                                                                                                                                    |
| `pnpm test`                                                              | 932 of 933 passed in 83 files. The failure is the pre-existing timing wait "keeps a term typed just before a page change" in `customer-pages.test.tsx`, which a clean `develop` worktree also fails and this change does not touch. Every test of `users-page.test.tsx` passed.                                               |
| `pnpm test:coverage`                                                     | 928 of 933 passed. The 5 failures are the same pre-existing timing waits: 4 in `customer-pages.test.tsx` and "refuses a 51st line but still sums into an existing one" in `order-editor.test.tsx`. With failures, Vitest prints no coverage report. CI does not run this gate; it runs `format:check`, `verify`, and `build`. |
| `pnpm build`                                                             | Exit 0 (first run; the second run changed only tests).                                                                                                                                                                                                                                                                        |
| `pnpm test:e2e`                                                          | 126 passed in 7.3 min, including `e2e/users.spec.ts` and `e2e/sync.spec.ts`.                                                                                                                                                                                                                                                  |
| `openspec validate add-user-management-screen --strict`                  | Valid.                                                                                                                                                                                                                                                                                                                        |

Red, Green, and Refactor evidence is in `tasks.md`: 27 failing tests in the first Red, 8 in the Red of the PM review fixes (section 7), 3 in the Red of the local code review fixes (section 8), and 8 in the Red of the second PM review (section 9).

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
