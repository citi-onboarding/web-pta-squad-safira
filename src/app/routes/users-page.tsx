import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { ResetPasswordForm } from "@/features/users/components/reset-password-form";
import { UserForm } from "@/features/users/components/user-form";
import { UserList } from "@/features/users/components/user-list";
import { userListAddress } from "@/features/users/lib/user-list-address";
import { usersQueryOptions } from "@/features/users/queries/users-query";
import {
  LOADING_USERS,
  REGISTER_USER,
  USERS_LOAD_FAILED,
  USERS_TEXT,
  USERS_TITLE,
} from "@/features/users/types/user-messages";
import type { User } from "@/features/users/types/users";
import { Button } from "@/shared/components/ui/button";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { paginate, parsePage } from "@/shared/lib/paginate";

// The administrator's users (FRONT-12, US-001). Pages of 25, like the other
// lists; the page lives in the address.
const USERS_PER_PAGE = 25;

type OpenForm =
  | { kind: "register" }
  | { kind: "edit"; user: User }
  | { kind: "reset"; user: User }
  | null;

export function UsersPage() {
  const client = useAuthApiClient();
  const [searchParams] = useSearchParams();
  const pagina = parsePage(searchParams.get("pagina"));
  const users = useQuery(usersQueryOptions(client));
  const [form, setForm] = useState<OpenForm>(null);
  const close = () => {
    setForm(null);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-2 font-bold">{USERS_TITLE}</h1>
          <p className="text-body text-muted">{USERS_TEXT}</p>
        </div>
        <Button
          className="self-start"
          onClick={() => {
            setForm({ kind: "register" });
          }}
        >
          <Plus aria-hidden="true" />
          {REGISTER_USER}
        </Button>
      </div>
      {users.data === undefined ? (
        users.isFetching ? (
          <LoadingState label={LOADING_USERS} />
        ) : (
          <ErrorState
            message={USERS_LOAD_FAILED}
            onRetry={() => void users.refetch()}
          />
        )
      ) : (
        <UserList
          page={paginate(users.data, pagina, USERS_PER_PAGE)}
          hrefForPage={userListAddress}
          onEdit={(user) => {
            setForm({ kind: "edit", user });
          }}
          onResetPassword={(user) => {
            setForm({ kind: "reset", user });
          }}
        />
      )}
      {form?.kind === "register" ? (
        <UserForm client={client} onClose={close} />
      ) : null}
      {form?.kind === "edit" ? (
        <UserForm client={client} user={form.user} onClose={close} />
      ) : null}
      {form?.kind === "reset" ? (
        <ResetPasswordForm client={client} user={form.user} onClose={close} />
      ) : null}
    </div>
  );
}
