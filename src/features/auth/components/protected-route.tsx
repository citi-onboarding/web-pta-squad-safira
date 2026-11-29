import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useSession } from "../queries/session-query";
import { SIGN_IN_FAILURE_MESSAGE } from "../types/auth-messages";

export function ProtectedRoute() {
  const location = useLocation();
  const session = useSession();

  if (session.isPending) {
    return <p role="status">Carregando...</p>;
  }

  // A failed later check keeps the known session, so the page stays.
  if (session.data) {
    return <Outlet />;
  }

  if (session.isError) {
    return <p role="alert">{SIGN_IN_FAILURE_MESSAGE}</p>;
  }

  return (
    <Navigate
      to="/entrar"
      replace
      state={{ from: `${location.pathname}${location.search}` }}
    />
  );
}
