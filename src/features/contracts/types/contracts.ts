import { z } from "zod";

// Copied from openapi.json of backend-pta-squad-safira, develop, commit
// 088715e (S3T01, #62). Strict like the contract (additionalProperties
// false): a renamed or extra field fails the read instead of showing a wrong
// contract. Keep in sync with it.

export const contractNoticeStatusSchema = z.enum([
  "EM_DIA",
  "AVISAR",
  "PRAZO_DE_AVISO_VENCIDO",
  "VENCIDO",
]);

// No leading or trailing space, like the server's pattern.
const contractNumberSchema = z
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
  avisoTratadoEm: z.null(),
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
  ]),
});

// The 400 of POST /contratos (ContractProblem): the fields the server refused.
export const contractInvalidProblemSchema = z.object({
  errors: z.array(z.object({ path: z.string(), message: z.string() })),
});

export type ContractNoticeStatus = z.infer<typeof contractNoticeStatusSchema>;
export type ContractClient = z.infer<typeof contractClientSchema>;
export type ContractListItem = z.infer<typeof contractListItemSchema>;
export type ContractSummary = z.infer<typeof contractSummarySchema>;
export type ContractList = z.infer<typeof contractListSchema>;
export type ContractDetail = z.infer<typeof contractDetailSchema>;
export type CreateContract = z.infer<typeof createContractSchema>;
