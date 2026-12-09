import { useState } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { userErrorCode } from "./user-error-code";
import {
  codeError,
  newUserBody,
  userChangesBody,
  validateUserForm,
} from "./user-form";
import type { UserFormErrors, UserFormValues } from "./user-form";
import { SAVE_FAILED } from "../types/user-messages";
import type { User } from "../types/users";
import { useCreateUser, useUpdateUser } from "../queries/user-mutations";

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

// The state and steps of "Cadastrar usuário" and "Editar {nome}": check the
// fields, ask before deactivating, send, and place the message of a refused
// save by its codigo. The typed password lives only in this state.
export function useUserForm(
  client: ApiClient,
  user: User | undefined,
  onSaved: (saved: User) => void,
  onUnchanged: () => void,
) {
  const [values, setValues] = useState(() => initialValues(user));
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [confirming, setConfirming] = useState(false);
  const create = useCreateUser(client);
  const update = useUpdateUser(client);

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
        onSuccess: (created) => {
          create.reset();
          onSaved(created);
        },
        onError: refused,
      });
      return;
    }
    const changes = userChangesBody(user, values);
    if (Object.keys(changes).length === 0) {
      onUnchanged();
      return;
    }
    update.mutate(
      { id: user.id, changes },
      {
        onSuccess: onSaved,
        onError: refused,
      },
    );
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

  return {
    values,
    errors,
    confirming,
    pending: create.isPending || update.isPending,
    change,
    submit,
    confirm: send,
    backFromConfirmation: () => {
      setConfirming(false);
    },
  };
}
