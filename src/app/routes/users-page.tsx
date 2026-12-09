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
import {
  USERS_KEY,
  usersQueryOptions,
} from "@/features/users/queries/users-query";
import {
  LOADING_USERS,
  REGISTER_USER,
  SIGN_OUT_AFTER_DEACTIVATION_FAILED,
  USERS_LOAD_FAILED,
  USERS_TEXT,
  USERS_TITLE,
} from "@/features/users/types/user-messages";
import type { User } from "@/features/users/types/users";
import { Button } from "@/shared/components/ui/button";
import { ErrorState } from "@/shared/components/ui/error-state";
import { RemoteContent } from "@/shared/components/ui/remote-content";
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
  const session = useSession();
  // Only an administrator reads the users. After a change of one's own role
  // the session is dropped, so the page stops reading before it leaves.
  const users = useQuery({
    ...usersQueryOptions(client),
    enabled: session.data?.papel === "ADMINISTRADOR",
  });
  const [form, setForm] = useState<OpenForm>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const close = () => {
    setForm(null);
  };

  // A page past the last shows the last one and moves the address there.
  const paged =
    users.data === undefined
      ? undefined
      : paginate(users.data, pagina, USERS_PER_PAGE);
  const moveTo =
    paged !== undefined && paged.page !== pagina ? paged.page : null;
  useEffect(() => {
    if (moveTo !== null) {
      void navigate(userListAddress(moveTo), { replace: true });
    }
  }, [moveTo, navigate]);

  // Like "Sair": the cookie goes too, so a reactivation later does not
  // reopen this browser without a password. The page leaves only after the
  // server confirms; `useSignOut` clears the queries then.
  function leaveAfterDeactivation() {
    signOut.mutate(undefined, {
      onSuccess: () => {
        void navigate("/entrar", { replace: true });
      },
    });
  }

  // After an edit the list and the ERP names are read again. A change to
  // one's own account takes effect at once: the session is read again,
  // another role forgets the administrator's data and goes to its initial
  // page, and a deactivated account signs out.
  function handleSaved(saved: User) {
    const own = saved.id === session.data?.id;
    if (own && !saved.ativo) {
      leaveAfterDeactivation();
      return;
    }
    if (own && saved.papel !== "ADMINISTRADOR") {
      // Without a kept session the protected route waits for the new one,
      // instead of showing the old page's access denial for a moment.
      queryClient.removeQueries({ queryKey: USERS_KEY });
      queryClient.removeQueries({ queryKey: sessionQueryKey });
      void navigate("/", { replace: true });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: USERS_KEY });
    if (own) {
      void queryClient.invalidateQueries({ queryKey: sessionQueryKey });
    }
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
      {signOut.isError && !signOut.isPending ? (
        <ErrorState
          message={SIGN_OUT_AFTER_DEACTIVATION_FAILED}
          onRetry={leaveAfterDeactivation}
        />
      ) : null}
      <RemoteContent
        data={paged}
        isFetching={users.isFetching}
        isError={users.isError}
        loadingLabel={LOADING_USERS}
        errorMessage={USERS_LOAD_FAILED}
        onRetry={() => void users.refetch()}
      >
        {(page) => (
          <UserList
            page={page}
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
