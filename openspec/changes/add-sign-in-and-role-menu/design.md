## Context

See `proposal.md` for motivation and scope and `specs/auth/spec.md` for the required behavior.

Current state of the repository (boilerplate only, no feature yet):

- `src/shared/lib/api/create-client.ts` builds an `ApiClient` from a base URL (`VITE_API_URL`, default `http://localhost:3001`). Request paths must be relative. It sends `credentials: "same-origin"` unless the caller passes another value.
- `src/shared/lib/query/create-query-client.ts` creates the TanStack Query client (`retry: 1`, `staleTime: 60_000`).
- `src/app/router.tsx` has a boilerplate home page at `/`; `src/app/router.test.tsx` and `e2e/application.spec.ts` assert its heading.
- Existing files are changed only when FRONT-01 asks for it explicitly or the feature cannot work without it. Only `src/app/router.tsx` meets that bar.
- Unit tests run with MSW and `onUnhandledRequest: "error"`; Playwright runs against `vite preview` with no back end.
- The back end (BACK-01) keeps the session in the HttpOnly cookie `distrilux_session` (SameSite=Lax) and allows CORS with credentials from `http://localhost:5173`.

Constraints from `AGENTS.md`: features never import other features; `src/app` composes routes and providers; components only render; `api/*.ts` functions receive an injected `ApiClient`; API responses are validated with Zod at the feature boundary.

## Goals / Non-Goals

**Goals:**

- One source of truth for "who is signed in": the TanStack Query cache entry of `GET /auth/me`.
- One declarative table that says, per role, which menu entries exist, which addresses they may open, and which page is their initial page, so later tasks only add rows.
- Every requirement scenario covered by a unit test; sign-in, role menu, access denial, and sign-out covered end to end.

**Non-Goals:**

- Final visuals (FRONT-02 design system).
- Real destination screens (placeholders only).
- Handling session expiry while a page is open beyond what the 401 answer of `GET /auth/me` already gives.

## Decisions

### D1. Session cookie through an auth-owned API client

The `auth` feature exposes `createAuthApiClient()`, which calls `createBrowserApiClient({ credentials: "include" })`. `src/app/providers.tsx` creates it once, when `AppProviders` mounts, and gives it to the router through a small React context owned by the feature (`AuthApiClientProvider` / `useAuthApiClient`), because `AGENTS.md` keeps provider composition in `src/app` and forbids components from creating the HTTP transport (review of pull request #10, decided by the squad manager on 29/11). Creating it at module load would keep the original `fetch`, which MSW replaces only after the test server starts. `AuthRoot` keeps only the `pageshow` handling (D7). Tests render the same provider with a client built by `createApiClient` against the MSW base URL.

- _Why_: the front end (`:5173`) and the API (`:3001`) are different origins, so the browser only sends the cookie with `include`. The user chose not to change `src/shared`.
- _Rejected_: changing the default in `src/shared/lib/api/create-client.ts` (affects every feature; decision deferred to the squad manager); a module-level singleton imported by components (breaks the injection rule).
- _Trade-off_: the next features that call authenticated routes need a client with credentials too. This is recorded for the squad manager; promoting it to `src/shared` later is a small, separate change.

### D2. Contract types and API functions

- `types/session.ts`: Zod schemas `roleSchema` (`VENDEDOR | GERENTE | FINANCEIRO | ADMINISTRADOR`), `sessionSchema` (`{ id, nome, papel }`), copied from the BACK-01 `openapi.json`, and the plain `Credentials` type (`{ email, senha }`); nothing validates the form data with a schema, because the fields are required in the form and the back end checks them.
- `api/login.ts` (`login`), `api/get-session.ts` (`getSession`), `api/logout.ts` (`logout`): one function per file, each receiving the `ApiClient`, with relative paths `auth/login`, `auth/me`, `auth/logout`.
- `getSession` turns a 401 `ApiError` into `null`; any other error is rethrown.
- _Why one file per call_: matches the files `pnpm gen:feature` generates. FRONT-01 lists only `api/login.ts`; the two extra files are within the same folder.
- _Rejected_: putting all three calls in `login.ts` (the name would not describe `logout` and `getSession`).

### D3. Session query and sign-in / sign-out mutations

- `queries/session-query.ts`: `sessionQueryOptions(client)` with key `["auth", "session"]` and `retry: false` (a 401 is not retried because it already resolves to `null`); `useSession()` wraps `useQuery` with the injected client.
- Sign-in uses `useMutation`. On success it writes the returned user into `["auth", "session"]` with `setQueryData` (no extra `GET /auth/me` round trip) and navigates. On a 401 `ApiError` the form shows "E-mail ou senha incorretos". The pending state of the mutation drives the button (`disabled`, `aria-busy`, label kept as "Entrar").
- Sign-out calls `logout`, then `queryClient.clear()`, then navigates to `/entrar` with `replace: true`.
- _Rejected_: storing the user in React state or `localStorage` (duplicates server state, forbidden by `AGENTS.md`).

### D4. Role table

`types/role-access.ts` (in the feature) holds two tables: per role, the ordered menu entries `{ path, label }`, whose first entry is the initial page; and the page access table, one row per route pattern with the roles that may open it. `canOpen(role, path)` matches the path against the patterns with React Router's `matchPath` (case-insensitive, trailing slash ignored, parameters such as `/pedidos/:id` allowed); an address that matches no row is denied (review of pull request #10, decided by the squad manager on 29/11).

| Role          | Menu (in order)                               | Initial page              |
| ------------- | --------------------------------------------- | ------------------------- |
| VENDEDOR      | `/clientes` Clientes, `/pedidos` Meus pedidos | `/clientes`               |
| GERENTE       | `/painel` Painel do comercial                 | `/painel`                 |
| FINANCEIRO    | `/fila` Fila do financeiro                    | `/fila`                   |
| ADMINISTRADOR | `/usuarios` Usuários                          | `/usuarios` (provisional) |

- _Why_: a page that is not a menu entry (a detail page, a form) can be allowed without adding a menu entry, and the comparison matches what React Router renders, so `/clientes/` is never denied while it shows the `/clientes` page.
- _Rejected_: allowing exactly the menu entries (the first version: it denied `/clientes/` and every future detail page); roles in each route's `handle` (the login page in `src/app` would need the route tree to check `state.from`, and `src/features` cannot import it).
- _Trade-off_: a new page needs a row in the access table as well as its route; without one it is denied, which fails safe.

### D5. Route composition in `src/app/router.tsx`

```
(providers.tsx)         AuthApiClientProvider
(pathless)              AuthRoot (pageshow)
  /entrar                 LoginPage (public)
  (pathless)              ProtectedRoute -> no session: <Navigate to="/entrar" state={{ from }} replace />
    /                       RoleHomeRedirect -> the role's initial page
    (pathless)              AppShell (menu + Sair + <Outlet />)
      (pathless)              RoleRoute -> role not allowed: "Você não tem acesso a esta página"
        /clientes, /pedidos, /painel, /fila, /usuarios
*                       NotFoundPage (unchanged)
```

- `ProtectedRoute` shows "Carregando..." while the session query is pending, so no protected content flashes before the answer; when the query fails (not a 401, which resolves to "no session"), it shows the generic sign-in failure message instead of redirecting.
- `/` is a child of `ProtectedRoute` that redirects to the role's initial page (`RoleHomeRedirect`); without a session, `ProtectedRoute` sends the visitor to `/entrar`, and after sign-in `/` resolves to the initial page. The boilerplate `HomePage` is no longer routed and was deleted after the PR #10 review; `src/app/router.test.tsx` and `e2e/application.spec.ts` are updated only where they asserted that page.
- After sign-in, the login page navigates to `state.from` when present, not `/entrar`, and `canOpen(role, from)`; otherwise to the role's initial page, as the prototype does (`login(u)` always opens the role's first menu entry). A requested page of another role therefore no longer shows the access-denied message after sign-in (review of pull request #10, decided by the squad manager on 29/11).
- `ProtectedRoute` checks the session data before the error: when a later check of a known session fails (TanStack Query keeps the data and sets the error), the page stays.
- `ProtectedRoute`, `RoleRoute`, and the access-denied message live in `src/features/auth/components/`; `AppShell` and the pages live in `src/app/`.
- The `*` route keeps its page.

### D6. Placeholder destination pages

`src/app/routes/` gets `clients-page.tsx`, `my-orders-page.tsx`, `sales-dashboard-page.tsx`, `finance-queue-page.tsx`, and `users-page.tsx`, each rendering only an `<h1>` with the menu label. The task that owns each screen replaces it.

### D7. Browser back after sign-out

`queryClient.clear()` removes every cached response, and `navigate("/entrar", { replace: true })` replaces the current history entry. Going back lands on an earlier protected page, `ProtectedRoute` asks `GET /auth/me` again, gets 401, and redirects to `/entrar`. Nothing renders while that request is pending (D5).

Browsers also keep whole earlier page loads in memory (the back/forward cache) and show them again on back without running the application from the start; the manual check found Chrome showing a signed-in page this way after "Sair". `AuthRoot` therefore listens to the `pageshow` event: when `event.persisted` is true, it resets the session query, so `ProtectedRoute` renders nothing at once and asks `GET /auth/me` again; a 401 then sends the user to `/entrar`.

- _Rejected_: `Cache-Control: no-store` on `index.html` (changes the server configuration owned by others, and browsers may still restore the page); reloading the whole page on `pageshow` (slower, and the frozen page stays visible until the reload finishes).

### D8. Tests

- Unit (Vitest + Testing Library + MSW): MSW handlers answer `http://localhost:3001/auth/*`; the system under test (form, routes, shell) is rendered for real with `createMemoryRouter(routes)` and a fresh query client per test.
- End to end (Playwright + axe): `page.route("**/auth/**")` answers the API inside the browser, including the CORS headers `Access-Control-Allow-Origin` (echoing the request origin, `http://127.0.0.1:4173`) and `Access-Control-Allow-Credentials: true`, because the preview server and the API base URL are different origins.

## Risks / Trade-offs

- [The simulated API in tests drifts from BACK-01] → schemas are copied from `openapi.json`, and the manual check with the four seeded users against the real back end is part of the tasks.
- [Other features forget `credentials: "include"`] → recorded in the change summary and the pull request for the squad manager.
- [Provisional decisions (administrator home, placeholder pages) are later reversed] → each is a single row or a single file to change; both are listed in the pull request.
- [The e2e build uses `VITE_API_URL` default `http://localhost:3001`] → `page.route` matches by path, so the host does not matter.

## Migration Plan

Not applicable: front-end only, no data or contract change. Rollback is reverting the pull request.

## Open Questions

The open questions and their provisional behavior are listed once, numbered, in `proposal.md` (questions 1 to 8). Question 5 (credentialed client as shared infrastructure) is the ADR candidate.
