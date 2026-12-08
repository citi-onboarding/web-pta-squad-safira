import { useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import { Modal } from "@/shared/components/ui/modal";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { passwordError } from "../lib/user-form";
import { useResetUserPassword } from "../queries/user-mutations";
import {
  RESET_FAILED,
  RESET_PASSWORD,
  RESET_PASSWORD_NOTICE,
  resetPasswordLabel,
} from "../types/user-messages";
import type { User } from "../types/users";

type ResetPasswordFormProps = {
  client: ApiClient;
  user: User;
  onClose: () => void;
};

// "Redefinir senha de {nome}". The new password is never shown after saving
// and lives only in this form's state.
export function ResetPasswordForm({
  client,
  user,
  onClose,
}: ResetPasswordFormProps) {
  const [senha, setSenha] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [failed, setFailed] = useState(false);
  const reset = useResetUserPassword(client, user.id);

  function submit() {
    const error = passwordError(senha);
    setFieldError(error);
    setFailed(false);
    if (error !== undefined) {
      return;
    }
    reset.mutate(senha, {
      onSuccess: () => {
        reset.reset();
        onClose();
      },
      onError: () => {
        setFailed(true);
      },
    });
  }

  return (
    <Modal
      open
      onOpenChange={onClose}
      title={resetPasswordLabel(user.nome)}
      description={RESET_PASSWORD_NOTICE}
      actionLabel={RESET_PASSWORD}
      onAction={submit}
      actionLoading={reset.isPending}
    >
      <div className="flex flex-col gap-4">
        {failed ? <Banner tone="error">{RESET_FAILED}</Banner> : null}
        <TextField
          label="Nova senha"
          type="password"
          value={senha}
          error={fieldError}
          autoComplete="new-password"
          onChange={(event) => {
            setSenha(event.target.value);
          }}
        />
      </div>
    </Modal>
  );
}
