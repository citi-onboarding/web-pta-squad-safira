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

`types/users.ts` copies `User`, the user list, `ErpSalesperson`, the create, change, and reset bodies, and `UserProblem` (the `codigo` enum) from `openapi.json` of PR #57 of the back end (commit `9a791c6`). Until PR #57 is merged, `GET /users/vendedores-erp` and the codes exist only in MSW. A refused save is an `ApiError` whose body is parsed with the problem schema; a body without a known `codigo` is an unexpected failure.

### Queries and mutations

`usersQueryOptions` uses the key `["users", "list"]` and `erpSalespeopleQueryOptions` uses `["users", "erp-salespeople"]`. Neither request has inputs. Every successful create, change, or reset invalidates `["users"]`, which reads both again, because a change of link or situation changes the ERP salespeople list. The ERP salespeople are asked only while a form shows "Vendedor no ERP".

### ERP salesperson link follows the role

The form shows "Vendedor no ERP" only for Vendedor, so only a salesperson keeps a link. A registration of another role omits `codigoVendedor`. An edit that saves another role sends `codigoVendedor: null`, which frees the name. This is how the administrator frees the name of an inactive user, as the task asks. An edit that keeps Vendedor sends the chosen name. The user's own current name stays available in its options.

Alternative rejected: keep the link of a user who leaves the Vendedor role. The name would stay occupied by someone the form no longer shows as a salesperson, and the administrator could not free it.

### Unavailable options in the shared select

`SelectOption` gains an optional `disabled`. A native `<option disabled>` keeps the name readable and announced, and the device picker still lists it. This is a small addition to a shared component, covered by its own test.

### Deactivation confirmation inside the form

Saving an active user as Inativo turns the edit form into a confirmation: "Desativar {nome}?", "A pessoa perde o acesso ao portal.", "Desativar", and "Voltar". No browser `confirm()`. "Voltar" returns to the form with what was typed.

### Passwords

Password fields use `type="password"` and `autocomplete="new-password"`. The value lives only in the open form's state. After a successful save, the form state is discarded and the mutation is reset, so its variables do not stay in the query client's mutation cache. Nothing goes to storage, the address, or logs.

### Interface texts

The task gives the title, the text, the columns, the role names, the button, the field names, the notice of the reset, and the five code messages. The rest follows the portal's other screens and is listed here so the reviewers can change it: "Carregando usuários…", "Não foi possível carregar os usuários. Tente de novo.", "Nenhum usuário cadastrado ainda.", the modal titles "Cadastrar usuário", "Editar {nome}", and "Redefinir senha de {nome}", the actions "Cadastrar", "Salvar", and "Redefinir senha", the column "Ações", the field validation messages, "Não foi possível salvar. Tente de novo.", "Não foi possível redefinir a senha. Tente de novo.", "Não foi possível carregar os vendedores do ERP.", and the deactivation confirmation.

### No ADR

The change adds one feature and one optional property to a shared component. It is reversible and sets no cross-cutting pattern.

## Risks / Trade-offs

- [PR #57 changes the contract before it is merged] → The schemas name their source commit; the MSW handlers and tests follow the same shapes, so a change fails the contract tests.
- [An edit to another role clears a link that someone wanted to keep] → The form shows the field only for Vendedor; the decision is recorded here and in the pull request for the PM.
- [The list grows past one page in the browser] → About ten accounts are expected; `GET /users` has no pages.
- [The first pull request of S3T08 changes `role-access.ts` and `router.tsx`] → This branch is stacked on it and is updated with `develop` after it is merged.

## Migration Plan

Frontend only. Rollback is a revert of the pull request.
