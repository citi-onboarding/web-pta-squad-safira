import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { createUser } from "../api/create-user";
import { resetUserPassword } from "../api/reset-user-password";
import { updateUser } from "../api/update-user";
import type { NewUser, UserChanges } from "../types/users";
import { USERS_KEY } from "./users-query";

// A password must not outlive its form: `gcTime: 0` drops the mutation, and
// its variables, as soon as the form stops observing it.
export function useCreateUser(client: ApiClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NewUser) => createUser(client, body),
    gcTime: 0,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });
}

// The users page reads the list again after an edit, because a change of
// one's own role must not read what the new role cannot see.
export function useUpdateUser(client: ApiClient) {
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: UserChanges }) =>
      updateUser(client, id, changes),
  });
}

export function useResetUserPassword(client: ApiClient, id: string) {
  return useMutation({
    mutationFn: (senha: string) => resetUserPassword(client, id, senha),
    gcTime: 0,
  });
}
