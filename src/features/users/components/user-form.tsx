import { useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import { Modal } from "@/shared/components/ui/modal";
import { SelectField } from "@/shared/components/ui/select-field";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { userErrorCode } from "../lib/user-error-code";
import {
  codeError,
  needsErpSalesperson,
  newUserBody,
  userChangesBody,
  validateUserForm,
} from "../lib/user-form";
import type { UserFormErrors, UserFormValues } from "../lib/user-form";
import { useCreateUser, useUpdateUser } from "../queries/users-query";
import {
  BACK,
  DEACTIVATE,
  DEACTIVATE_TEXT,
  REGISTER,
  REGISTER_USER,
  ROLE_LABELS,
  SAVE,
  SAVE_FAILED,
  deactivateTitle,
  editUserLabel,
} from "../types/user-messages";
import { roleSchema } from "../types/users";
import type { Role, User } from "../types/users";

import { ErpSalespersonField } from "./erp-salesperson-field";

const ROLE_OPTIONS = roleSchema.options.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

const SITUATION_OPTIONS = [
  { value: "ativo", label: "Ativo" },
  { value: "inativo", label: "Inativo" },
];

function initialValues(user: User | undefined): UserFormValues {
  return {
    nome: user?.nome ?? "",
    email: user?.email ?? "",
    papel: user?.papel ?? "VENDEDOR",
    senha: "",
    codigoVendedor: user?.codigoVendedor ?? "",
    ativo: user?.ativo ?? true,
  };
}

type UserFormProps = {
  client: ApiClient;
  // The user to edit; without one the form registers a new user.
  user?: User;
  onClose: () => void;
};

// "Cadastrar usuário" and "Editar {nome}". Deactivating asks first, inside
// the same dialog. The typed password lives only in this form's state.
export function UserForm({ client, user, onClose }: UserFormProps) {
  const [values, setValues] = useState(() => initialValues(user));
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [confirming, setConfirming] = useState(false);
  const create = useCreateUser(client);
  const update = useUpdateUser(client, user?.id ?? "");
  const pending = create.isPending || update.isPending;

  function change(next: Partial<UserFormValues>) {
    setValues((current) => ({ ...current, ...next }));
  }

  function refused(error: unknown) {
    const codigo = userErrorCode(error);
    setConfirming(false);
    setErrors(codigo === null ? { form: SAVE_FAILED } : codeError(codigo));
  }

  function send() {
    if (user === undefined) {
      create.mutate(newUserBody(values), {
        onSuccess: () => {
          create.reset();
          onClose();
        },
        onError: refused,
      });
      return;
    }
    update.mutate(userChangesBody(values), {
      onSuccess: onClose,
      onError: refused,
    });
  }

  function submit() {
    const found = validateUserForm(
      values,
      user === undefined ? "create" : "edit",
    );
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    if (user?.ativo === true && !values.ativo) {
      setConfirming(true);
      return;
    }
    send();
  }

  if (confirming && user !== undefined) {
    return (
      <Modal
        open
        onOpenChange={() => {
          setConfirming(false);
        }}
        title={deactivateTitle(user.nome)}
        description={DEACTIVATE_TEXT}
        cancelLabel={BACK}
        actionLabel={DEACTIVATE}
        onAction={send}
        actionLoading={pending}
      />
    );
  }

  return (
    <Modal
      open
      onOpenChange={onClose}
      title={user === undefined ? REGISTER_USER : editUserLabel(user.nome)}
      actionLabel={user === undefined ? REGISTER : SAVE}
      onAction={submit}
      actionLoading={pending}
    >
      <div className="flex flex-col gap-4">
        {errors.form ? <Banner tone="error">{errors.form}</Banner> : null}
        <TextField
          label="Nome"
          value={values.nome}
          error={errors.nome}
          autoComplete="off"
          onChange={(event) => {
            change({ nome: event.target.value });
          }}
        />
        {user === undefined ? (
          <TextField
            label="E-mail"
            type="email"
            value={values.email}
            error={errors.email}
            autoComplete="off"
            onChange={(event) => {
              change({ email: event.target.value });
            }}
          />
        ) : null}
        <SelectField
          label="Papel"
          value={values.papel}
          options={ROLE_OPTIONS}
          onChange={(event) => {
            change({ papel: event.target.value as Role });
          }}
        />
        {needsErpSalesperson(values.papel) ? (
          <ErpSalespersonField
            client={client}
            value={values.codigoVendedor}
            error={errors.codigoVendedor}
            editedUserId={user?.id}
            onChange={(codigoVendedor) => {
              change({ codigoVendedor });
            }}
          />
        ) : null}
        {user === undefined ? (
          <TextField
            label="Senha inicial"
            type="password"
            value={values.senha}
            error={errors.senha}
            autoComplete="new-password"
            onChange={(event) => {
              change({ senha: event.target.value });
            }}
          />
        ) : (
          <SelectField
            label="Situação"
            value={values.ativo ? "ativo" : "inativo"}
            options={SITUATION_OPTIONS}
            onChange={(event) => {
              change({ ativo: event.target.value === "ativo" });
            }}
          />
        )}
      </div>
    </Modal>
  );
}
