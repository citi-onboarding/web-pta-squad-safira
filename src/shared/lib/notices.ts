import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";
import {
  contractClientSchema,
  contractListItemSchema,
} from "@/shared/lib/contract-list";

// GET /avisos (E03), read by the dashboard's box and the menu count
// (ADR-003). Copied from openapi.json of the backend change
// handle-contract-notices. Strict like the contract: an extra field fails the
// read instead of showing a wrong notice. Keep in sync with it.

export const orderWaitingForFinanceSchema = z.strictObject({
  id: z.uuid(),
  numero: z.int().min(1),
  cliente: contractClientSchema,
  vendedor: z.strictObject({
    id: z.uuid(),
    nome: z.string(),
  }),
  totalCentavos: z.int().min(0),
  aguardandoDesde: z.iso.datetime({ offset: true }),
});

export const noticesSchema = z.strictObject({
  contratos: z.array(contractListItemSchema),
  pedidos: z.array(orderWaitingForFinanceSchema),
});

export type OrderWaitingForFinance = z.infer<
  typeof orderWaitingForFinanceSchema
>;
export type Notices = z.infer<typeof noticesSchema>;

// The contracts that need notice and the orders waiting for finance for more
// than one business day, in the server's order.
export function listNotices(client: ApiClient): Promise<Notices> {
  return client.request("avisos", { schema: noticesSchema });
}

export const NOTICES_KEY = ["notices"] as const;

// PRD F13: the box and the count follow the server without a reload.
export function noticesQueryOptions(client: ApiClient, enabled: boolean) {
  return queryOptions({
    queryKey: NOTICES_KEY,
    queryFn: () => listNotices(client),
    enabled,
    staleTime: 0,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
}
