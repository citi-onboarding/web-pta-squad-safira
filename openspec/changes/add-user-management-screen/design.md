## Context

See `proposal.md` for the motivation. `/usuarios` is a placeholder inside the role-protected routes and already belongs only to ADMINISTRADOR. `GET /users` returns every user at once, without pages, so the 25-per-page split happens in the browser with `paginate` from `src/shared/lib/paginate.ts`, as the client list does. The shared `Modal`, `TextField`, `SelectField`, `DataTable`, `Pagination`, `StatusChip`, and list states cover the screen, except that `SelectField` cannot mark an option as unavailable. A feature cannot import another feature, so the `users` feature cannot reuse the role names of `auth`.

## Goals / Non-Goals

**Goals:**

- A new `users` feature with its own schemas, API calls, queries, mutations, and components.
- Messages chosen only by `codigo`.
- No password kept after its form closes.

**Non-Goals:**

- No server-side paging, sorting, or search of users.
- No change to `auth` or to who may open `/usuarios`.

## Decisions

### Contract copied by hand

`types/users.ts` copies `User`, the user list, `ErpSalesperson`, the create, change, and reset bodies, and `UserProblem` (the `codigo` enum) from `openapi.json` of the back end. PR #57 and #59 are now on `develop` (merge commit `9dc7962`), and the users routes and schemas there match the copy made from commit `9a791c6`; only the `detail` text of `VENDEDOR_DESCONHECIDO` changed, and the portal never reads `detail`. The MSW problems use the status of each code from `USER_PROBLEM_STATUS`: 409 for `EMAIL_JA_CADASTRADO`, `VENDEDOR_JA_LIGADO`, and `ULTIMO_ADMINISTRADOR`, 422 for `VENDEDOR_DESCONHECIDO`, and 400 for `VENDEDOR_SEM_CODIGO`, which the server now also returns for an empty `codigoVendedor`. A refused save is an `ApiError` whose body is parsed with the problem schema; a body without a known `codigo` is an unexpected failure.

### Queries and mutations

`usersQueryOptions` uses the key `["users", "list"]` and `erpSalespeopleQueryOptions` uses `["users", "erp-salespeople"]`. Neither request has inputs. Every successful create or change reads `["users"]` again, both lists, because a change of link or situation changes the ERP salespeople list. A create invalidates it in `useCreateUser`. A change is invalidated by `UsersPage`, which knows the session: after a change of one's own role the new role cannot read the users, so the page drops them instead of reading them again (PM review of PR #36, second round). `useUpdateUser(client)` takes the id with the changes, so the registration form does not create an edit mutation with an empty id. A password reset changes no list, so it invalidates nothing. The ERP salespeople are asked only while a form shows "Vendedor no ERP". `UserForm` is their only reader: it reads the query once and gives the names, the failure, and the retry to `ErpSalespersonField`, which only renders.

### ERP salesperson link follows the role

The form shows "Vendedor no ERP" only for Vendedor, so only a salesperson keeps a link. A registration of another role omits `codigoVendedor`. An edit sends only the fields that differ from the user the form opened with (`userChangesBody(user, values)`), so a save never undoes a change another administrator made meanwhile to an untouched field; a save with no difference closes the form without a request (PM review of PR #36, second round). An edit that saves another role for a linked user sends `codigoVendedor: null`, which frees the name; a user with no link receives no `codigoVendedor`. This is how the administrator frees the name of an inactive user, as the task asks. An edit that keeps Vendedor sends the chosen name. The user's own current name stays available in its options.

The chosen name is always an option, so the select shows what a save sends. While the ERP names load it reads as the name alone, and "Cadastrar" or "Salvar" is unavailable: the form reads the same query as the field and disables its action while that query has no data and is fetching. A failed load disables it too: the field then shows only the failure and "Tentar de novo", so a send would carry a name the screen does not show (local code review). The form computes the readiness from the query it owns. When the loaded list omits the name, it reads "{name} (não está mais no ERP)" (PM review of PR #36).

Alternative rejected: keep the link of a user who leaves the Vendedor role. The name would stay occupied by someone the form no longer shows as a salesperson, and the administrator could not free it.

### Occupant with the role

An unavailable name reads "{name} (ligado a {user}, {role})", with ", inativo" at the end for an inactive user. `ErpSalesperson.usuario.papel` comes with the contract. A person who leaves the Vendedor role keeps the name until the administrator frees it, so without the role a name held by a manager would look like a mistake (PM review of PR #36).

### One map of role names

The roles live once, in `src/shared/lib/roles.ts`: `roleSchema`, the `Role` type, and `ROLE_LABELS`, typed `Record<Role, string>` so a role without a name is a type error. The session schema of `auth` and the user schemas of `users` both read `roleSchema`, and the shell header and the users screen read the names; the two features may not import each other (PM review of PR #36, second round). The map has the names of the task: "Vendedor", "Gerente comercial", "Financeiro", and "Administrador". The header used to read "Administrador (TI)"; no spec asked for "(TI)", and one name keeps the header and the user list in step.

### Editing one's own account

The form gives the saved user to `onSaved`. `UsersPage`, in `src/app`, knows the session: when the saved user is the signed-in one, it reads the session again (`["auth", "session"]`), so the menu and permissions follow at once. When the saved role is not ADMINISTRADOR it goes to `/`, which sends the person to the initial page of the new role. When the account was deactivated it signs out with the same mutation as "Sair" (`POST /auth/logout` clears the cookie and needs no session) and goes to `/entrar` only after the server confirms; `useSignOut` clears the query client then. Clearing only the cache would leave the cookie, which would work again if another administrator reactivated the account. When the sign-out fails, the page stays and shows "Sua conta foi desativada, mas não foi possível sair do portal. Tente de novo." with "Tentar de novo", which sends it again (PM review of PR #36, second round). For a role change it removes the users queries and the session query before going to `/`, so the protected route waits for the new session instead of showing the access denial of the old page for a moment, and the e-mails and roles of everyone leave the cache. The users query is enabled only while the session is an administrator's, so the page does not read the list again in the instant before it leaves, which would end in 403. `onSaved` runs before `onClose`, so the page acts on the save while the form still exists. The users feature stays apart from the auth feature, which only `src/app` joins.

### Loading versus failure in `RemoteContent`

`RemoteContent` shows the error only when the query failed and is not fetching (`isError && !isFetching`), as the rest of the portal checks. A paused or disabled query without data shows the loading state. `/sync` and `/usuarios` pass both flags (PM review of PR #36, second round).

### Unavailable options in the shared select

`SelectOption` gains an optional `disabled`. A native `<option disabled>` keeps the name readable and announced, and the device picker still lists it. This is a small addition to a shared component, covered by its own test.

### Form state outside the queries

`useUserForm` keeps the values, the errors, the confirmation step, and the sends; it lives in `lib/use-user-form.ts`. `queries/` keeps only the query options and the mutations (PM review nitpick).

### Deactivation confirmation inside the form

Saving an active user as Inativo turns the edit form into a confirmation: "Desativar {nome}?", "A pessoa perde o acesso ao portal.", "Desativar", and "Voltar". No browser `confirm()`. "Voltar" returns to the form with what was typed.

### Passwords

Password fields use `type="password"` and `autocomplete="new-password"`. The value lives only in the open form's state. After a successful save, the form state is discarded and the mutation is reset, so its variables do not stay in the query client's mutation cache. Nothing goes to storage, the address, or logs.

### Interface texts

The task gives the title, the text, the columns, the role names, the button, the field names, the notice of the reset, and the five code messages. The rest follows the portal's other screens and is listed here so the reviewers can change it: "Carregando usuários…", "Não foi possível carregar os usuários. Tente de novo.", "Nenhum usuário cadastrado ainda.", the modal titles "Cadastrar usuário", "Editar {nome}", and "Redefinir senha de {nome}", the actions "Cadastrar", "Salvar", and "Redefinir senha", the column "Ações", the field validation messages, "Não foi possível salvar. Tente de novo.", "Não foi possível redefinir a senha. Tente de novo.", "Não foi possível carregar os vendedores do ERP.", "Sua conta foi desativada, mas não foi possível sair do portal. Tente de novo.", and the deactivation confirmation.

### No ADR

The change adds one feature and one optional property to a shared component. It is reversible and sets no cross-cutting pattern.

## Risks / Trade-offs

- [The back-end contract changes again] → The schemas name their source commit; the MSW handlers and tests follow the same shapes, so a change fails the contract tests.
- [An edit to another role clears a link that someone wanted to keep] → The form shows the field only for Vendedor; the decision is recorded here and in the pull request for the PM.
- [The list grows past one page in the browser] → About ten accounts are expected; `GET /users` has no pages. A page past the last moves the address to the last page, with the rule of `/sync` and `/pedidos` (`lastPage` in `src/shared/lib/past-last-page.ts`).
- [The first pull request of S3T08 changes `role-access.ts` and `router.tsx`] → This branch is stacked on it and is updated with `develop` after it is merged.

## Migration Plan

Frontend only. Rollback is a revert of the pull request.
