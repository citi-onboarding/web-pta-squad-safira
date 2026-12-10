import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getChurnRiskList } from "../api/get-churn-risk-list";
import { recordChurnRiskContact } from "../api/record-churn-risk-contact";
import type {
  ChurnRiskListFilters,
  ChurnRiskList,
  ChurnRiskScope,
  RecordContactInput,
} from "../types/churn-risk";

const LIST_KEY = ["churn-risk", "list"] as const;

// The list of one scope and filters. The page reads it again every time it
// is shown (`staleTime` 0), because the weekly calculation and other
// people's contacts change it; the client profile reuses it for one minute
// (`PROFILE_STALE_TIME` in profile-contact.tsx).
export function churnRiskListQueryOptions(
  client: ApiClient,
  filters: ChurnRiskListFilters,
  scope: ChurnRiskScope,
) {
  return queryOptions({
    queryKey: [...LIST_KEY, scope, filters] as const,
    queryFn: () => getChurnRiskList(client, filters),
    staleTime: 0,
  });
}

// Records the contact. A recorded contact replaces the item in every list
// kept in the cache, so another filter does not show it without the
// contact; reads still on the way are cancelled first, so a late answer from
// before the contact does not erase it, and a list cancelled on its first
// read is read again. A refusal reads the lists again without waiting for
// them, so the dialog closes at once.
export function useRecordChurnRiskContact(client: ApiClient) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      riscoId,
      input,
    }: {
      riscoId: string;
      input: RecordContactInput;
    }) => recordChurnRiskContact(client, riscoId, input),
    onSuccess: async (result) => {
      if (result.kind === "recorded") {
        await queryClient.cancelQueries({ queryKey: LIST_KEY });
        queryClient.setQueriesData<ChurnRiskList>(
          { queryKey: LIST_KEY },
          (list) =>
            list && {
              ...list,
              itens: list.itens.map((item) =>
                item.riscoId === result.item.riscoId ? result.item : item,
              ),
            },
        );
        void queryClient.refetchQueries({
          queryKey: LIST_KEY,
          type: "active",
          predicate: (query) => query.state.data === undefined,
        });
        return;
      }
      void queryClient.invalidateQueries({ queryKey: LIST_KEY });
    },
  });
}
