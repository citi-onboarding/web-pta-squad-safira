import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { createUser } from "../api/create-user";
import { listErpSalespeople } from "../api/list-erp-salespeople";
import { listUsers } from "../api/list-users";
import { resetUserPassword } from "../api/reset-user-password";
import { updateUser } from "../api/update-user";
import type { NewUser, UserChanges } from "../types/users";

// Every users query starts with this key, so one invalidation reads the list
// and the ERP salespeople again.
const USERS_KEY = ["users"] as const;

export function usersQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: [...USERS_KEY, "list"] as const,
    queryFn: () => listUsers(client),
  });
}

export function erpSalespeopleQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: [...USERS_KEY, "erp-salespeople"] as const,
    queryFn: () => listErpSalespeople(client),
  });
}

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

export function useUpdateUser(client: ApiClient, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: UserChanges) => updateUser(client, id, changes),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });
}

export function useResetUserPassword(client: ApiClient, id: string) {
  return useMutation({
    mutationFn: (senha: string) => resetUserPassword(client, id, senha),
    gcTime: 0,
  });
}
