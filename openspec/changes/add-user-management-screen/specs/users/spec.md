## Purpose

Let the administrator create and maintain the portal accounts of DistriLux: each person's name, e-mail, role, ERP salesperson link, situation, and password, with the server's rules shown in Portuguese.

## ADDED Requirements

### Requirement: User list

The portal SHALL show the ADMINISTRADOR a "Usuários" page at `/usuarios` with the title "Usuários" and the text "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira.". The page SHALL list the users in the order the server returns them, in a table with the columns Nome, E-mail, Papel, Vendedor no ERP, and Situação. Papel SHALL read "Vendedor", "Gerente comercial", "Financeiro", or "Administrador". Vendedor no ERP SHALL show the linked ERP salesperson name, or "—" when there is none. Situação SHALL show "Ativo" or "Inativo".

#### Scenario: Administrator sees the users

- **WHEN** an ADMINISTRADOR opens `/usuarios` and the server returns a salesperson linked to "Juliana Freitas", an inactive manager, and an administrator
- **THEN** the page shows one row per user with the name, the e-mail, the role in Portuguese, "Juliana Freitas" or "—", and "Ativo" or "Inativo"

#### Scenario: Another role opens the page

- **WHEN** a signed-in VENDEDOR opens `/usuarios`
- **THEN** the portal shows "Você não tem acesso a esta página" and does not ask the server for the users

### Requirement: User list pages and states

The list SHALL show 25 users per page with the portal's pagination, with the page in the address (`/usuarios?pagina=2`). An invalid page SHALL show the first page, and a page past the last SHALL show the last page and change the address to it. While the users load, the page SHALL show "Carregando usuários…". When they cannot load, it SHALL show "Não foi possível carregar os usuários. Tente de novo." with "Tentar de novo". When there is no user, it SHALL show "Nenhum usuário cadastrado ainda.". On a 390 px screen each user SHALL show as a card with the same labels and values, without horizontal scrolling.

#### Scenario: Second page

- **WHEN** the server returns 30 users and the administrator follows "Próxima"
- **THEN** the address becomes `/usuarios?pagina=2` and the page shows the last 5 users

#### Scenario: Page past the last one

- **WHEN** the administrator opens `/usuarios?pagina=9` and there are 30 users
- **THEN** the page shows the second page and the address becomes `/usuarios?pagina=2`

#### Scenario: Loading, error, and retry

- **WHEN** the users are loading, then fail, and the administrator selects "Tentar de novo" after the server recovers
- **THEN** the page shows "Carregando usuários…", then the error message, then the users

#### Scenario: No user

- **WHEN** the server returns no user
- **THEN** the page shows "Nenhum usuário cadastrado ainda."

### Requirement: User registration

"+ Cadastrar usuário" SHALL open a form with Nome, E-mail, Papel, and Senha inicial. "Vendedor no ERP" SHALL appear only when Papel is Vendedor. Its options SHALL be the ERP salesperson names from the server. A name already linked to a user SHALL be unavailable and SHALL read "{name} (ligado a {user}, {role})", or "{name} (ligado a {user}, {role}, inativo)" when that user is inactive, where {role} is the role in Portuguese, because a person who leaves the Vendedor role keeps the name. While the names load, the field SHALL show the chosen name. While the names load or cannot load, "Cadastrar" or "Salvar" SHALL be unavailable, so the form never sends a name the field does not show. Every role SHALL be available, including Administrador. Before sending, the form SHALL require a name ("Informe o nome."), a valid e-mail ("Informe um e-mail válido."), a password of at least 8 characters ("A senha precisa ter pelo menos 8 caracteres."), and, for Vendedor, an ERP salesperson ("Escolha o vendedor do ERP."). A user of any other role SHALL be created without an ERP salesperson. When the ERP salespeople cannot load, the field SHALL show "Não foi possível carregar os vendedores do ERP." with "Tentar de novo", and the form SHALL send nothing until the names load. After a successful registration, the form SHALL close, and the list and the ERP salespeople SHALL be read again.

#### Scenario: Salesperson linked to an ERP salesperson

- **WHEN** the administrator registers "Juliana Freitas" as Vendedor with the ERP salesperson "Juliana Freitas" and a valid password
- **THEN** the server receives the name, the e-mail, the password, the role `VENDEDOR`, and `codigoVendedor` "Juliana Freitas", the form closes, and the list is read again

#### Scenario: Another administrator

- **WHEN** the administrator registers a user with the role Administrador
- **THEN** the form has no "Vendedor no ERP" field and the server receives the role `ADMINISTRADOR` without an ERP salesperson

#### Scenario: Salesperson without an ERP salesperson

- **WHEN** the administrator chooses Vendedor and sends the form without choosing the ERP salesperson
- **THEN** the form shows "Escolha o vendedor do ERP." and sends nothing

#### Scenario: Linked names are unavailable

- **WHEN** the ERP salespeople include a name linked to an active salesperson and another linked to an inactive manager
- **THEN** both are unavailable options that read "ligado a {user}, Vendedor" and "ligado a {user}, Gerente comercial, inativo"

#### Scenario: Names still loading

- **WHEN** the form shows "Vendedor no ERP" and the ERP salespeople are still loading
- **THEN** the field shows the chosen name, and "Cadastrar" or "Salvar" is unavailable until the names load

#### Scenario: ERP salespeople fail to load

- **WHEN** the administrator chooses Vendedor and the ERP salespeople fail to load, then load after "Tentar de novo"
- **THEN** the field shows "Não foi possível carregar os vendedores do ERP.", "Cadastrar" is unavailable, and then the names show and "Cadastrar" is available again

#### Scenario: Short password

- **WHEN** the administrator types a password of 7 characters
- **THEN** the form shows "A senha precisa ter pelo menos 8 caracteres." and sends nothing

### Requirement: User editing and deactivation

"Editar {nome}" on each row SHALL open a form with the user's name, role, ERP salesperson (only for Vendedor), and situation (Ativo or Inativo). Saving SHALL send only the fields the administrator changed in the form, so a save never undoes what another administrator changed in the meantime in a field left untouched. When nothing changed, "Salvar" SHALL close the form without sending. Moving a Vendedor linked to an ERP salesperson to another role SHALL clear that link, which frees the name. A user of another role who still holds a name SHALL keep it when the role does not change from Vendedor, so renaming that user never frees the name; a user with no link SHALL not receive a cleared link. The user's own ERP salesperson SHALL be available in the options. When the ERP no longer lists it, it SHALL stay the chosen option and read "{name} (não está mais no ERP)", so the form never sends a name the field does not show. When the situation changes from Ativo to Inativo, saving SHALL first ask on the screen "Desativar {nome}?" with "A pessoa perde o acesso ao portal.", "Desativar", and "Voltar", and SHALL send only after "Desativar". After a successful save, the form SHALL close, and the list and the ERP salespeople SHALL be read again.

#### Scenario: Change of name and role

- **WHEN** the administrator edits a salesperson, changes the name, chooses Gerente comercial, and saves
- **THEN** the server receives the new name, the role `GERENTE`, and `codigoVendedor` null, and the list is read again

#### Scenario: Only the name changed

- **WHEN** the administrator edits a manager, changes only the name, and saves
- **THEN** the server receives only the new name, without the role, the situation, or an ERP salesperson

#### Scenario: Renaming a manager who still holds an ERP salesperson

- **WHEN** the administrator only changes the name of a Gerente comercial still linked to the ERP salesperson "Bruna Dias"
- **THEN** the server receives only the new name, and the link to "Bruna Dias" stays

#### Scenario: Nothing changed

- **WHEN** the administrator opens "Editar {nome}" and saves without changing anything
- **THEN** the form closes and nothing is sent

#### Scenario: ERP salesperson no longer in the ERP

- **WHEN** the administrator edits a salesperson whose ERP salesperson the ERP no longer lists
- **THEN** the field shows "{name} (não está mais no ERP)" as the chosen option

#### Scenario: Deactivation asks first

- **WHEN** the administrator sets an active user to Inativo and saves
- **THEN** the screen asks "Desativar {nome}?" and nothing is sent until "Desativar"; "Voltar" returns to the form without sending

#### Scenario: Deactivation confirmed

- **WHEN** the administrator confirms with "Desativar"
- **THEN** the server receives `ativo` false and the list shows the user as "Inativo"

### Requirement: Editing one's own account

When the administrator saves a change to their own account, the portal SHALL read the session again, so the menu, the header, and the permissions follow the saved role and name at once. When the saved role is not ADMINISTRADOR, the portal SHALL take them to the initial page of the new role. In both cases the portal SHALL forget the users and the ERP salespeople it read, and SHALL not ask the server for them again. When they deactivated their own account, the portal SHALL sign them out, clearing the session cookie as "Sair" does, and take them to the sign-in page, so a later reactivation does not reopen that browser without a password. It SHALL leave only after the server confirms the sign-out; when the sign-out fails, the page SHALL show "Sua conta foi desativada, mas não foi possível sair do portal. Tente de novo." with "Tentar de novo", which asks the server again.

#### Scenario: Own role changed

- **WHEN** the signed-in administrator changes their own role to Financeiro and saves, with another active administrator
- **THEN** the portal shows the FINANCEIRO menu and the "Clientes" page, without reloading

#### Scenario: Own account deactivated

- **WHEN** the signed-in administrator sets their own account to Inativo and confirms, with another active administrator
- **THEN** the portal signs them out and shows the sign-in page

#### Scenario: Sign-out fails after an own deactivation

- **WHEN** the signed-in administrator deactivates their own account and the server fails the sign-out, then accepts it after "Tentar de novo"
- **THEN** the page shows "Sua conta foi desativada, mas não foi possível sair do portal. Tente de novo." and stays, and after "Tentar de novo" the portal shows the sign-in page

#### Scenario: Administrator data forgotten after an own role change

- **WHEN** the signed-in administrator changes their own role to Financeiro and saves
- **THEN** the portal no longer keeps the users or the ERP salespeople and does not ask the server for them again

#### Scenario: Another user's account

- **WHEN** the administrator saves a change to another user
- **THEN** the portal stays on "Usuários" with the administrator menu

### Requirement: Password reset

"Redefinir senha de {nome}" on each row SHALL open a form with "Nova senha" and the notice "A pessoa passa a entrar só com a nova senha.". The new password SHALL have at least 8 characters. After the server accepts it, the form SHALL close. The password SHALL never be shown after saving, and SHALL not be kept by the portal after the form closes.

#### Scenario: New password

- **WHEN** the administrator types a new password of 8 characters for a user and confirms
- **THEN** the server receives the password for that user, the form closes, and reopening it shows an empty field

#### Scenario: Short new password

- **WHEN** the new password has fewer than 8 characters
- **THEN** the form shows "A senha precisa ter pelo menos 8 caracteres." and sends nothing

### Requirement: Error messages by code

The portal SHALL choose the message of a refused save by the server's `codigo`, never by its text:

- `EMAIL_JA_CADASTRADO`: "Já existe um usuário com este e-mail." on the E-mail field.
- `VENDEDOR_JA_LIGADO`: "Este vendedor do ERP já está ligado a outro usuário." on the Vendedor no ERP field.
- `VENDEDOR_DESCONHECIDO`: "Este nome não aparece como vendedor em nenhum cliente do ERP." on the Vendedor no ERP field.
- `VENDEDOR_SEM_CODIGO`: "Escolha o vendedor do ERP." on the Vendedor no ERP field.
- `ULTIMO_ADMINISTRADOR`: "O portal precisa de pelo menos um administrador ativo." in the form.

Any other failure SHALL show "Não foi possível salvar. Tente de novo." in the form, or "Não foi possível redefinir a senha. Tente de novo." for a password reset. The form SHALL stay open with what was typed.

#### Scenario: Each code shows its message

- **WHEN** the server refuses a save with each of the five codes
- **THEN** the form shows the message of that code in its place

#### Scenario: Last administrator

- **WHEN** the administrator tries to deactivate the only active administrator and confirms
- **THEN** the form shows "O portal precisa de pelo menos um administrador ativo." and the user stays active in the list

#### Scenario: Text that does not match the code

- **WHEN** the server refuses with `VENDEDOR_JA_LIGADO` and a `detail` about the e-mail
- **THEN** the message is the one of `VENDEDOR_JA_LIGADO`

#### Scenario: Unexpected failure

- **WHEN** the server fails with status 500
- **THEN** the form shows "Não foi possível salvar. Tente de novo." and stays open
