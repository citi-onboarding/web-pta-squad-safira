import { z } from "zod";

import {
  contractListItemSchema,
  contractNumberSchema,
} from "@/shared/lib/contract-list";

// Copied from openapi.json of backend-pta-squad-safira, develop, commit
// 088715e (S3T01, #62). Strict like the contract (additionalProperties
// false): a renamed or extra field fails the read instead of showing a wrong
// contract. Keep in sync with it. The list (`GET /contratos`) is shared with
// the dashboard and lives in `src/shared/lib/contract-list.ts` (ADR-003).

export const contractDetailSchema = z.strictObject({
  ...contractListItemSchema.shape,
  prazoPagamentoDias: z.int().min(0).nullable(),
  volumeMinimoCentavos: z.int().min(0).nullable(),
  arquivo: z.string().min(1),
  documentoId: z.uuid().nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
});

// The body of POST /contratos. The server computes `dataLimiteAviso`; the
// portal never sends it (RN-19).
export const createContractSchema = z.strictObject({
  numero: contractNumberSchema,
  clienteId: z.uuid(),
  inicio: z.iso.date(),
  fim: z.iso.date(),
  avisoPrevioDias: z.int().min(0).max(3650),
  antecedenciaAvisoDias: z.int().min(30).max(3650).optional(),
  renovacaoAutomatica: z.boolean(),
  prazoPagamentoDias: z.int().min(0).max(2_147_483_647).optional(),
  volumeMinimoCentavos: z.int().min(0).max(2_147_483_647).optional(),
  temAditivo: z.boolean(),
  arquivo: z
    .string()
    .min(1)
    // A file name, without a folder.
    .regex(/^[^/\\]*$/),
  documentoId: z.uuid().optional(),
});

// The 409 and 422 of POST /contratos (ContractCreateProblem). The screen
// reads `codigo` only, never `detail`.
export const contractCreateProblemSchema = z.object({
  codigo: z.enum([
    "CONTRATO_JA_CADASTRADO",
    "CLIENTE_NAO_ENCONTRADO",
    "DOCUMENTO_NAO_ENCONTRADO",
    // IA-04: the triage's document was already confirmed (409), or is not a
    // contract waiting for confirmation any more (422).
    "DOCUMENTO_JA_CONFIRMADO",
    "DOCUMENTO_INVALIDO",
  ]),
});

// The 400 of POST /contratos (ContractProblem): the fields the server refused.
export const contractInvalidProblemSchema = z.object({
  errors: z.array(z.object({ path: z.string(), message: z.string() })),
});

export type ContractDetail = z.infer<typeof contractDetailSchema>;
export type CreateContract = z.infer<typeof createContractSchema>;
