import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import {
  Link,
  matchPath,
  Outlet,
  ScrollRestoration,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { useSignOut } from "@/features/auth/queries/sign-out-mutation";
import { menuByRole, menuEntryFor } from "@/features/auth/types/role-access";
import type { Role } from "@/features/auth/types/session";
import { ErpDownBanner } from "@/features/erp-sync/components/erp-down-banner";
import { ErpSyncIndicator } from "@/features/erp-sync/components/erp-sync-indicator";
import { syncStatusQueryOptions } from "@/features/erp-sync/queries/sync-status-query";
import logo from "@/shared/assets/brand/logo-horizontal.svg";
import { SelectField } from "@/shared/components/ui/select-field";
import { ThemeSwitch } from "@/shared/components/ui/theme-switch";
import { cn } from "@/shared/lib/cn";
import { fromOfState, isOriginAt } from "@/shared/lib/navigation-origin";
import { noticesQueryOptions } from "@/shared/lib/notices";
import { ROLE_LABELS } from "@/shared/lib/roles";

// E03: the menu entry that shows the manager's pending notices.
const NOTICES_ENTRY = "/contratos";

function pendingNotices(count: number): string {
  return count === 1 ? "1 aviso pendente" : `${String(count)} avisos pendentes`;
}

// The entry of the list the page was opened from (navigation-origin.ts).
function entryOfOrigin(role: Role, state: unknown) {
  const origin = fromOfState(state);
  return origin
    ? menuByRole[role].find((entry) => isOriginAt(origin, entry.path))
    : undefined;
}

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();
  const signOut = useSignOut();
  const client = useAuthApiClient();
  const syncStatus = useQuery(syncStatusQueryOptions(client));
  // The same query as the dashboard's box, so both show the same count.
  const notices = useQuery(
    noticesQueryOptions(client, session.data?.papel === "GERENTE"),
  );

  // "Sair" clears the session before the sign-in screen replaces this page.
  if (!session.data) {
    return null;
  }

  const menu = menuByRole[session.data.papel];
  const noticeCount =
    session.data.papel === "GERENTE" && notices.data
      ? notices.data.contratos.length + notices.data.pedidos.length
      : 0;
  const countOf = (entry: { path: string }) =>
    entry.path === NOTICES_ENTRY ? noticeCount : 0;
  // Same rule as NavLink: letter case, a trailing slash and the pages under
  // an entry still mark it. A page outside the menu marks none. A page opened
  // from another entry's list (a profile from "Clientes em risco") stays
  // under that entry, which the list sends as the navigation origin.
  const currentEntry =
    entryOfOrigin(session.data.papel, location.state) ??
    menuEntryFor(session.data.papel, location.pathname);
  const onEntryPage =
    currentEntry !== undefined &&
    matchPath(
      { path: currentEntry.path, caseSensitive: false },
      location.pathname,
    ) !== null;
  // Off the entry page, a blank first option lets any entry be chosen,
  // including the one the page sits under.
  const blankOption = !currentEntry
    ? "Escolha uma página"
    : onEntryPage
      ? null
      : `Dentro de ${currentEntry.label}`;

  function handleSignOut() {
    signOut.mutate(undefined, {
      onSuccess: () => {
        void navigate("/entrar", { replace: true });
      },
    });
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* A new page opens at its top; the browser back button returns to where
          the person was (DESIGN.md, "Application shell"). */}
      <ScrollRestoration />
      {/* From tablet width up the header and the menu stay in place and only
          the content scrolls, so "Sair" is always in view. On the phone only
          the bar with the menu select and "Sair" stays: the header scrolls
          away, so the fixed part takes little of a small screen. */}
      <header className="flex h-16 items-center justify-between gap-4 border-b bg-surface px-4 md:sticky md:top-0 md:z-20 md:px-6">
        {/* The logo follows the theme color through a mask (DESIGN.md, "Logo"). */}
        <span
          role="img"
          aria-label="DistriLux"
          className="block aspect-[762/87] w-40 shrink-0 bg-foreground"
          style={{
            maskImage: `url(${logo})`,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            WebkitMaskImage: `url(${logo})`,
            WebkitMaskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
          }}
        />
        <ErpSyncIndicator
          status={syncStatus.data}
          className="hidden min-w-0 lg:flex"
        />
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex min-w-0 flex-col items-end leading-tight">
            <span className="max-w-full truncate text-body font-semibold">
              {session.data.nome}
            </span>
            <span className="max-w-full truncate text-caption text-muted">
              {ROLE_LABELS[session.data.papel]}
            </span>
          </div>
          <ThemeSwitch />
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <nav
          aria-label="Menu"
          className="sticky top-0 z-20 flex items-end gap-3 border-b bg-surface px-4 py-3 md:top-16 md:h-[calc(100dvh-4rem)] md:w-60 md:shrink-0 md:flex-col md:items-stretch md:self-start md:overflow-y-auto md:border-r md:border-b-0 md:px-3 md:py-5"
        >
          <SelectField
            label="Ir para"
            hideLabel
            options={[
              ...(blankOption ? [{ value: "", label: blankOption }] : []),
              ...menu.map((entry) => ({
                value: entry.path,
                label:
                  countOf(entry) > 0
                    ? `${entry.label} (${String(countOf(entry))})`
                    : entry.label,
              })),
            ]}
            value={onEntryPage ? currentEntry.path : ""}
            onChange={(event) => {
              if (event.target.value) {
                void navigate(event.target.value);
              }
            }}
            className="flex-1 md:hidden"
          />
          <ul className="hidden flex-col gap-1 md:flex">
            {menu.map((entry) => (
              <li key={entry.path}>
                <Link
                  to={entry.path}
                  aria-current={
                    entry.path === currentEntry?.path ? "page" : undefined
                  }
                  className={cn(
                    "flex h-10 items-center rounded-tile px-3 font-medium text-muted transition-colors hover:bg-highlight/40 hover:text-foreground",
                    entry.path === currentEntry?.path &&
                      "bg-highlight font-semibold text-highlight-fg hover:bg-highlight hover:text-highlight-fg",
                  )}
                >
                  {entry.label}
                  {countOf(entry) > 0 ? (
                    <>
                      {" "}
                      <span className="sr-only">
                        {pendingNotices(countOf(entry))}
                      </span>
                      <span
                        aria-hidden="true"
                        className="ml-auto rounded-full bg-primary px-2 text-caption font-semibold text-primary-fg tabular-nums"
                      >
                        {countOf(entry)}
                      </span>
                    </>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
          {/* The divider lives on the wrapper so the button text stays centered. */}
          <div className="shrink-0 md:mt-auto md:border-t md:pt-3">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signOut.isPending}
              className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-tile px-3 font-medium text-muted transition-colors hover:bg-highlight/40 hover:text-foreground disabled:cursor-not-allowed disabled:text-disabled-fg disabled:hover:bg-transparent md:h-10"
            >
              <LogOut aria-hidden="true" className="size-4" />
              Sair
            </button>
            {signOut.isError ? (
              <p role="alert" className="px-3 pt-1 text-caption text-danger">
                Não foi possível sair. Tente novamente.
              </p>
            ) : null}
          </div>
        </nav>
        {/* min-w-0 lets a wide table scroll inside its own box instead of
            pushing the whole page sideways. */}
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          {/* Below the large width the header has no room: the indicator goes here. */}
          <ErpSyncIndicator
            status={syncStatus.data}
            className="mb-4 lg:hidden"
          />
          <ErpDownBanner status={syncStatus.data} className="mb-6" />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
