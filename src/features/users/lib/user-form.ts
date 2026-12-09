import { z } from "zod";

import type { SelectOption } from "@/shared/components/ui/select-field";

import {
  CHOOSE_ERP_SALESPERSON,
  CODE_MESSAGES,
  EMAIL_INVALID,
  NAME_REQUIRED,
  PASSWORD_TOO_SHORT,
  linkedTo,
  notInErp,
} from "../types/user-messages";
import type {
  ErpSalesperson,
  NewUser,
  Role,
  User,
  UserChanges,
  UserErrorCode,
} from "../types/users";

export const MIN_PASSWORD_LENGTH = 8;

export type UserFormValues = {
  nome: string;
  email: string;
  papel: Role;
  senha: string;
  codigoVendedor: string;
  ativo: boolean;
};

export type UserFormField = "nome" | "email" | "senha" | "codigoVendedor";
export type UserFormErrors = Partial<Record<UserFormField | "form", string>>;

export function passwordError(senha: string): string | undefined {
  return senha.length < MIN_PASSWORD_LENGTH ? PASSWORD_TOO_SHORT : undefined;
}

// Only a salesperson is linked to an ERP salesperson.
export function needsErpSalesperson(papel: Role): boolean {
  return papel === "VENDEDOR";
}

// The rules checked before sending; the server checks them again.
export function validateUserForm(
  values: UserFormValues,
  mode: "create" | "edit",
): UserFormErrors {
  const errors: UserFormErrors = {};
  if (values.nome.trim() === "") {
    errors.nome = NAME_REQUIRED;
  }
  if (mode === "create" && !z.email().safeParse(values.email.trim()).success) {
    errors.email = EMAIL_INVALID;
  }
  if (mode === "create") {
    errors.senha = passwordError(values.senha);
  }
  if (needsErpSalesperson(values.papel) && values.codigoVendedor === "") {
    errors.codigoVendedor = CODE_MESSAGES.VENDEDOR_SEM_CODIGO;
  }
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  );
}

export function newUserBody(values: UserFormValues): NewUser {
  return {
    nome: values.nome.trim(),
    email: values.email.trim(),
    senha: values.senha,
    papel: values.papel,
    ...(needsErpSalesperson(values.papel)
      ? { codigoVendedor: values.codigoVendedor }
      : {}),
  };
}

// Only what the administrator changed in the form, so a save never undoes
// what another administrator changed meanwhile in an untouched field.
// A salesperson moved to another role frees the ERP salesperson name; a person
// of another role who still holds a name keeps it unless the role changes.
export function userChangesBody(
  user: User,
  values: UserFormValues,
): UserChanges {
  const changes: UserChanges = {};
  const nome = values.nome.trim();
  if (nome !== user.nome) {
    changes.nome = nome;
  }
  if (values.papel !== user.papel) {
    changes.papel = values.papel;
  }
  if (values.ativo !== user.ativo) {
    changes.ativo = values.ativo;
  }
  if (needsErpSalesperson(values.papel)) {
    if (values.codigoVendedor !== user.codigoVendedor) {
      changes.codigoVendedor = values.codigoVendedor;
    }
  } else if (needsErpSalesperson(user.papel) && user.codigoVendedor !== null) {
    changes.codigoVendedor = null;
  }
  return changes;
}

// Where the message of each code goes in the form.
export function codeError(codigo: UserErrorCode): UserFormErrors {
  const message = CODE_MESSAGES[codigo];
  switch (codigo) {
    case "EMAIL_JA_CADASTRADO":
      return { email: message };
    case "ULTIMO_ADMINISTRADOR":
      return { form: message };
    default:
      return { codigoVendedor: message };
  }
}

// The ERP names as options. A name held by another user is unavailable and
// says who holds it; the edited user's own name stays available.
// The chosen name stays an option even while the list loads (undefined) or
// when the ERP no longer lists it, so the select shows what a save sends.
export function erpSalespersonOptions(
  salespeople: readonly ErpSalesperson[] | undefined,
  editedUserId?: string,
  chosen = "",
): SelectOption[] {
  const loaded = salespeople ?? [];
  const missing =
    chosen !== "" &&
    !loaded.some(({ codigoVendedor }) => codigoVendedor === chosen);
  const missingLabel = salespeople === undefined ? chosen : notInErp(chosen);
  return [
    { value: "", label: CHOOSE_ERP_SALESPERSON },
    ...(missing ? [{ value: chosen, label: missingLabel }] : []),
    ...loaded.map(({ codigoVendedor, usuario }) =>
      usuario === null || usuario.id === editedUserId
        ? { value: codigoVendedor, label: codigoVendedor }
        : {
            value: codigoVendedor,
            label: `${codigoVendedor} (${linkedTo(usuario.nome, usuario.papel, usuario.ativo)})`,
            disabled: true,
          },
    ),
  ];
}
