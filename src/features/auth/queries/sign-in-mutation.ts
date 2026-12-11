import { useMutation, useQueryClient } from "@tanstack/react-query";

import { getSession } from "../api/get-session";
import { login } from "../api/login";
import { useAuthApiClient } from "../components/auth-api-client-context";
import type { Credentials } from "../types/session";
import { sessionQueryKey } from "./session-query";

export function useSignIn() {
  const client = useAuthApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    // The sign-in answer says nothing about substitutions, so a salesperson's
    // profile is read before the first page shows. If that fails, the sign-in
    // answer is enough to go on.
    mutationFn: async (credentials: Credentials) => {
      const session = await login(client, credentials);
      if (session.papel !== "VENDEDOR") {
        return session;
      }
      const profile = await getSession(client).catch(() => null);
      return profile ?? session;
    },
    onSuccess: (session) => {
      // Drop anything kept from a previous session that ended without "Sair".
      queryClient.clear();
      queryClient.setQueryData(sessionQueryKey, session);
    },
  });
}
