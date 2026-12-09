import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import {
  sessionQueryKey,
  useSession,
} from "@/features/auth/queries/session-query";
import { useSignOut } from "@/features/auth/queries/sign-out-mutation";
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
import { RemoteContent } from "@/shared/components/ui/remote-content";
import { paginate, parsePage } from "@/shared/lib/paginate";
import { lastPage } from "@/shared/lib/past-last-page";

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
  const session = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const close = () => {
    setForm(null);
  };

  // A page past the last shows the last one and moves the address there.
  const last =
    users.data === undefined
      ? null
      : lastPage(users.data.length, USERS_PER_PAGE);
  const moveTo = last !== null && pagina > last ? last : null;
  useEffect(() => {
    if (moveTo !== null) {
      void navigate(userListAddress(moveTo), { replace: true });
    }
  }, [moveTo, navigate]);

  // A change to one's own account takes effect at once: the session is read
  // again, another role goes to its initial page, and a deactivated account
  // goes to the sign-in page.
  function handleSaved(saved: User) {
    if (saved.id !== session.data?.id) {
      return;
    }
    if (!saved.ativo) {
      // Like "Sair": the cookie goes too, so a reactivation later does not
      // reopen this browser without a password.
      signOut.mutate(undefined, {
        onSettled: () => {
          queryClient.clear();
          void navigate("/entrar", { replace: true });
        },
      });
      return;
    }
    if (saved.papel !== "ADMINISTRADOR") {
      // Without a kept session the protected route waits for the new one,
      // instead of showing the old page's access denial for a moment.
      queryClient.removeQueries({ queryKey: sessionQueryKey });
      void navigate("/", { replace: true });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: sessionQueryKey });
  }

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
      <RemoteContent
        data={users.data}
        isFetching={users.isFetching}
        loadingLabel={LOADING_USERS}
        errorMessage={USERS_LOAD_FAILED}
        onRetry={() => void users.refetch()}
      >
        {(list) => (
          <UserList
            page={paginate(list, pagina, USERS_PER_PAGE)}
            hrefForPage={userListAddress}
            onEdit={(user) => {
              setForm({ kind: "edit", user });
            }}
            onResetPassword={(user) => {
              setForm({ kind: "reset", user });
            }}
          />
        )}
      </RemoteContent>
      {form?.kind === "register" ? (
        <UserForm client={client} onClose={close} />
      ) : null}
      {form?.kind === "edit" ? (
        <UserForm
          client={client}
          user={form.user}
          onClose={close}
          onSaved={handleSaved}
        />
      ) : null}
      {form?.kind === "reset" ? (
        <ResetPasswordForm client={client} user={form.user} onClose={close} />
      ) : null}
    </div>
  );
}
