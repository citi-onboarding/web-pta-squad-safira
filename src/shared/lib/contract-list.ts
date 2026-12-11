import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import type { ApiClient } from "@/shared/lib/api/create-client";

// GET /contratos, read by the contracts page and the dashboard's notices
// (ADR-003). Copied from openapi.json of backend-pta-squad-safira, develop,
// commit 088715e (S3T01, #62). Strict like the contract (additionalProperties
// false): a renamed or extra field fails the read instead of showing a wrong
// contract. Keep in sync with it.

export const contractNoticeStatusSchema = z.enum([
  "EM_DIA",
  "AVISAR",
  "PRAZO_DE_AVISO_VENCIDO",
  "VENCIDO",
]);

// No leading or trailing space, like the server's pattern.
export const contractNumberSchema = z
  .string()
  .min(1)
  .regex(/^\S(?:[\s\S]*\S)?$/);

export const contractClientSchema = z.strictObject({
  id: z.uuid(),
  codigoErp: z.string(),
  razaoSocial: z.string(),
});

export const contractListItemSchema = z.strictObject({
  id: z.uuid(),
  numero: contractNumberSchema,
  cliente: contractClientSchema,
  inicio: z.iso.date(),
  fim: z.iso.date(),
  avisoPrevioDias: z.int().min(0),
  antecedenciaAvisoDias: z.int().min(30).max(3650),
  renovacaoAutomatica: z.boolean(),
  temAditivo: z.boolean(),
  dataLimiteAviso: z.iso.date(),
  situacao: contractNoticeStatusSchema,
  diasAteDataLimite: z.int(),
  // Null until "notice handled" exists (E03); a time once it does, so the
  // list keeps loading when the backend starts filling it.
  avisoTratadoEm: z.iso.datetime({ offset: true }).nullable(),
  // Who handled the notice (E03, backend #76); the screens do not show it yet.
  avisoTratadoPorNome: z.string().nullable(),
});

export const contractSummarySchema = z.strictObject({
  emDia: z.int().min(0),
  avisar: z.int().min(0),
  prazoDeAvisoVencido: z.int().min(0),
  vencido: z.int().min(0),
});

export const contractListSchema = z.strictObject({
  contratos: z.array(contractListItemSchema),
  resumo: contractSummarySchema,
});

export type ContractNoticeStatus = z.infer<typeof contractNoticeStatusSchema>;
export type ContractClient = z.infer<typeof contractClientSchema>;
export type ContractListItem = z.infer<typeof contractListItemSchema>;
export type ContractSummary = z.infer<typeof contractSummarySchema>;
export type ContractList = z.infer<typeof contractListSchema>;

// Every contract, nearest notice deadline first, with the status counts.
// Screens filter and page them themselves.
export function listContracts(client: ApiClient): Promise<ContractList> {
  return client.request("contratos", { schema: contractListSchema });
}

// Every contract under one key, whatever the screen: saving a contract reads
// it again for the list and the dashboard's notices alike.
export const CONTRACTS_KEY = ["contracts"] as const;

export function contractListQueryOptions(client: ApiClient) {
  return queryOptions({
    queryKey: [...CONTRACTS_KEY, "list"] as const,
    queryFn: () => listContracts(client),
  });
}
