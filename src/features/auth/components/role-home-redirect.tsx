import { Navigate } from "react-router-dom";

import { useSession } from "../queries/session-query";
import { initialPathFor } from "../types/role-access";

export function RoleHomeRedirect() {
  const session = useSession();

  if (!session.data) {
    return null;
  }

  return <Navigate to={initialPathFor(session.data.papel)} replace />;
}
