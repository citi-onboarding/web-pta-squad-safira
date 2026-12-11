## Why

There is no way to create an account in the portal other than calling the API by hand: `/usuarios` is a placeholder. Without this screen the DistriLux accounts (five salespeople, the sales manager, finance, and other administrators) cannot be created, and homologation (QA-01) cannot start. US-001 gives the administrator the registration of people, with each salesperson linked to the ERP salesperson that defines the portfolio. This change implements the second part of FRONT-11 + FRONT-12 (S3T08), FRONT-12.

## What Changes

- `/usuarios` (ADMINISTRADOR only, menu entry already present) lists the users with "Usuários" and "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira.". The columns are Nome, E-mail, Papel (Vendedor, Gerente comercial, Financeiro, Administrador), Vendedor no ERP ("—" when there is none), and Situação (Ativo or Inativo). The list has 25 users per page in the browser, with the page in the address, and loading, error with "Tentar de novo", and empty states. At 390 px the rows become cards.
- "+ Cadastrar usuário" opens a form with Nome, E-mail, Papel, Senha inicial (at least 8 characters), and, only for Vendedor, "Vendedor no ERP". The options come from the ERP salespeople list; names already linked show as unavailable, with "ligado a {nome}" or "ligado a {nome}, inativo". Any role can be created, including another administrator.
- "Editar {nome}" changes the name, role, ERP salesperson, and situation. Deactivating asks for confirmation on the screen.
- "Redefinir senha de {nome}" sets a new password of at least 8 characters, with the notice "A pessoa passa a entrar só com a nova senha.".
- Errors are shown by the API's `codigo`, never by its text. After a save, the list and the ERP salespeople are read again. A password is never shown after saving, nor kept in the browser.

## Capabilities

### New Capabilities

- `users`: the administrator's user management screen.

### Modified Capabilities

None. The `/usuarios` menu entry and its restriction to ADMINISTRADOR already exist in `auth`.

## Impact

- Business: the administrator creates and maintains every account; homologation can start (QA-01).
- Security: the server enforces that only ADMINISTRADOR manages users and that at least one active administrator remains (`ULTIMO_ADMINISTRADOR`). The initial password is typed by the administrator and delivered to the person outside the portal. The portal never shows a saved password, never logs it, and keeps it only in the open form. A deactivated user loses access on the next request, because the server checks `ativo` on every call.
- API contract: consumes `GET /users`, `POST /users`, `PATCH /users/{id}`, and `POST /users/{id}/redefinir-senha` (BACK-01, already in `develop`), and `GET /users/vendedores-erp` with the coded errors of BACK-14 (`backend-pta-squad-safira` PR #57, `openapi.json` at commit `9a791c6`). Every answer is validated with Zod at the feature boundary. Until PR #57 is merged, `GET /users/vendedores-erp` and the codes exist only in MSW. No API change is requested.

## In scope

- The `users` feature: schemas, API calls, queries and mutations, list, user form, deactivation confirmation, and reset password form.
- The `/usuarios` page replacing the placeholder.
- Unavailable options in the shared select field.
- MSW handlers for the users routes, unit tests, and a Playwright + axe test at desktop and 390 px.

## Out of scope

- Deleting a user, "Último acesso" (the database does not store it, BACK-14), and changing one's own password.
- Self-registration.
- Any change to who may open `/usuarios`.
