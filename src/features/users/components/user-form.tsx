import { useQuery } from "@tanstack/react-query";

import { Banner } from "@/shared/components/ui/banner";
import { Modal } from "@/shared/components/ui/modal";
import { SelectField } from "@/shared/components/ui/select-field";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { ROLE_LABELS, roleSchema } from "@/shared/lib/roles";

import { useUserForm } from "../lib/use-user-form";
import { needsErpSalesperson } from "../lib/user-form";
import { erpSalespeopleQueryOptions } from "../queries/users-query";
import {
  BACK,
  DEACTIVATE,
  DEACTIVATE_TEXT,
  REGISTER,
  REGISTER_USER,
  SAVE,
  deactivateTitle,
  editUserLabel,
} from "../types/user-messages";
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

type UserFormProps = {
  client: ApiClient;
  // The user to edit; without one the form registers a new user.
  user?: User;
  onClose: () => void;
  // Called with the saved user before the form closes.
  onSaved?: (saved: User) => void;
};

// "Cadastrar usuário" and "Editar {nome}". Deactivating asks first, inside
// the same dialog. The typed password lives only in this form's state.
export function UserForm({ client, user, onClose, onSaved }: UserFormProps) {
  const {
    values,
    errors,
    confirming,
    pending,
    change,
    submit,
    confirm,
    backFromConfirmation,
  } = useUserForm(
    client,
    user,
    (saved) => {
      onSaved?.(saved);
      onClose();
    },
    onClose,
  );
  // The form is the only reader of the ERP names. While it shows "Vendedor
  // no ERP", it sends only after the names loaded, because a failed or
  // pending load hides the chosen name.
  const showsErpSalesperson = needsErpSalesperson(values.papel);
  const salespeople = useQuery({
    ...erpSalespeopleQueryOptions(client),
    enabled: showsErpSalesperson,
  });
  const namesReady = !showsErpSalesperson || salespeople.data !== undefined;

  if (confirming && user !== undefined) {
    return (
      <Modal
        open
        onOpenChange={backFromConfirmation}
        title={deactivateTitle(user.nome)}
        description={DEACTIVATE_TEXT}
        cancelLabel={BACK}
        actionLabel={DEACTIVATE}
        onAction={confirm}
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
      actionDisabled={!namesReady}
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
        {showsErpSalesperson ? (
          <ErpSalespersonField
            salespeople={salespeople.data}
            failed={salespeople.isError && !salespeople.isFetching}
            onRetry={() => void salespeople.refetch()}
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
