import { z } from "zod";

// Copied from the BACK-03 contract: GET /sync/status in openapi.json of
// backend-pta-squad-safira, pull request #16, commit 4cb3873.
export const syncStatusSchema = z.object({
  ultimaSincronizacaoOk: z.iso.datetime({ offset: true }).nullable(),
  ultimoResultado: z
    .enum(["EM_ANDAMENTO", "SUCESSO", "PARCIAL", "FALHA"])
    .nullable(),
});

export type SyncStatus = z.infer<typeof syncStatusSchema>;
