import type { Role, UserErrorCode } from "./users";

// Interface texts of "Usuários" (FRONT-12). The task gives the title, the
// text, the columns, the roles, the button, the fields, the reset notice, and
// the code messages; the rest follows the portal's other screens (see the
// design of add-user-management-screen).
export const USERS_TITLE = "Usuários";
export const USERS_TEXT =
  "Não há autocadastro. Cada vendedor é ligado ao vendedor do ERP, que define a carteira.";
export const USERS_CAPTION = "Usuários do portal";
export const LOADING_USERS = "Carregando usuários…";
export const USERS_LOAD_FAILED =
  "Não foi possível carregar os usuários. Tente de novo.";
export const NO_USER_YET = "Nenhum usuário cadastrado ainda.";
export const NO_ERP_SALESPERSON = "—";

export const REGISTER_USER = "Cadastrar usuário";
export const REGISTER = "Cadastrar";
export const SAVE = "Salvar";
export const RESET_PASSWORD = "Redefinir senha";
export const RESET_PASSWORD_NOTICE =
  "A pessoa passa a entrar só com a nova senha.";

export const ROLE_LABELS: Record<Role, string> = {
  VENDEDOR: "Vendedor",
  GERENTE: "Gerente comercial",
  FINANCEIRO: "Financeiro",
  ADMINISTRADOR: "Administrador",
};

export function editUserLabel(nome: string): string {
  return `Editar ${nome}`;
}

export function resetPasswordLabel(nome: string): string {
  return `Redefinir senha de ${nome}`;
}

export function deactivateTitle(nome: string): string {
  return `Desativar ${nome}?`;
}
export const DEACTIVATE_TEXT = "A pessoa perde o acesso ao portal.";
export const DEACTIVATE = "Desativar";
export const BACK = "Voltar";

export const CHOOSE_ERP_SALESPERSON = "Escolha o vendedor do ERP";
export function linkedTo(nome: string, ativo: boolean): string {
  return ativo ? `ligado a ${nome}` : `ligado a ${nome}, inativo`;
}
export const ERP_SALESPEOPLE_LOAD_FAILED =
  "Não foi possível carregar os vendedores do ERP.";
export const TRY_AGAIN = "Tentar de novo";

export const NAME_REQUIRED = "Informe o nome.";
export const EMAIL_INVALID = "Informe um e-mail válido.";
export const PASSWORD_TOO_SHORT =
  "A senha precisa ter pelo menos 8 caracteres.";
export const SAVE_FAILED = "Não foi possível salvar. Tente de novo.";
export const RESET_FAILED =
  "Não foi possível redefinir a senha. Tente de novo.";

// The message of each refused save, chosen by `codigo` (BACK-14).
export const CODE_MESSAGES: Record<UserErrorCode, string> = {
  EMAIL_JA_CADASTRADO: "Já existe um usuário com este e-mail.",
  VENDEDOR_JA_LIGADO: "Este vendedor do ERP já está ligado a outro usuário.",
  VENDEDOR_DESCONHECIDO:
    "Este nome não aparece como vendedor em nenhum cliente do ERP.",
  VENDEDOR_SEM_CODIGO: "Escolha o vendedor do ERP.",
  ULTIMO_ADMINISTRADOR:
    "O portal precisa de pelo menos um administrador ativo.",
};
