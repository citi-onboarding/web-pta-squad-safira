import { z } from "zod";

// Copied from the BACK-04 contract: `SyncRun` and `SyncRunPage` of
// GET /sync/registros in openapi.json of backend-pta-squad-safira, develop,
// commit 5d2aaef. The type, result, and detail texts come ready in Portuguese.
export const syncRunSchema = z.object({
  iniciouEm: z.iso.datetime({ offset: true }),
  tipo: z.string(),
  resultado: z.enum(["EM_ANDAMENTO", "SUCESSO", "PARCIAL", "FALHA"]),
  resultadoTexto: z.string(),
  detalhe: z.string(),
});

export const syncRunPageSchema = z.object({
  itens: z.array(syncRunSchema),
  total: z.int().min(0),
  pagina: z.int().min(1),
  tamanhoPagina: z.int().min(1),
});

export type SyncRun = z.infer<typeof syncRunSchema>;
export type SyncRunPage = z.infer<typeof syncRunPageSchema>;
