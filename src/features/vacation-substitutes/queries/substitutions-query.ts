import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { createSubstitution } from "../api/create-substitution";
import { endSubstitution } from "../api/end-substitution";
import { listSubstitutionSalespeople } from "../api/list-substitution-salespeople";
import { listSubstitutions } from "../api/list-substitutions";
import type { NewSubstitution } from "../types/substitutions";

const LIST_KEY = ["substitutions", "list"] as const;
export const SALESPEOPLE_KEY = ["substitutions", "salespeople"] as const;

export function substitutionsQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: LIST_KEY,
    queryFn: () => listSubstitutions(client),
  });
}

export function substitutionSalespeopleQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: SALESPEOPLE_KEY,
    queryFn: () => listSubstitutionSalespeople(client),
  });
}

// Both read the list again after any answer: a refusal or a lost answer may
// mean that the list on screen is no longer true.
export function useCreateSubstitution(client: ApiClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NewSubstitution) => createSubstitution(client, body),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: LIST_KEY });
    },
  });
}

export function useEndSubstitution(client: ApiClient) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => endSubstitution(client, id),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: LIST_KEY });
    },
  });
}
