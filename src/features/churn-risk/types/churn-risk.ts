import { z } from "zod";

// Copied from the S3T05 contract: openapi.json of backend-pta-squad-safira,
// PR #48 (948f349), with the DistriLux answer to question 20 from PR #62,
// merged into develop as commit 94ac0d0 (ChurnRiskList, ChurnRiskListItem,
// ChurnRiskContact, ChurnContactOutcome, RecordChurnRiskContact,
// ChurnRiskContactProblem). Keep in sync with it.

export const CONTACT_OUTCOMES = [
  "VAI_VOLTAR_A_COMPRAR",
  "SEM_INTERESSE",
  "PROBLEMA_COM_A_DISTRILUX",
  "SEM_RESPOSTA",
  // Marks the client as lost after the salesperson checked (question 18).
  "CLIENTE_PERDIDO",
] as const;

export const churnContactOutcomeSchema = z.enum(CONTACT_OUTCOMES);

export const NEXT_ACTION_MAX_LENGTH = 500;

export const churnRiskContactSchema = z.object({
  em: z.iso.datetime({ offset: true }),
  porNome: z.string(),
  // Both null only on contacts recorded before question 20 was answered.
  resultado: churnContactOutcomeSchema.nullable(),
  proximaAcao: z.string().min(1).max(NEXT_ACTION_MAX_LENGTH).nullable(),
});

export const churnRiskListItemSchema = z.object({
  riscoId: z.uuid(),
  cliente: z.object({
    id: z.uuid(),
    codigoErp: z.string(),
    razaoSocial: z.string(),
    segmento: z.string(),
  }),
  codigoVendedor: z.string(),
  vendedorNome: z.string().nullable(),
  // The list never has the low band.
  faixa: z.enum(["ALTO", "MEDIO"]),
  motivoPrincipal: z.string(),
  calculadoEm: z.iso.datetime({ offset: true }),
  ultimaCompraEm: z.iso.date().nullable(),
  // May be zero or negative (an unpaid credit note larger than the sales).
  faturamento12MesesCentavos: z.int(),
  // The client's most recent contact, from any calculation.
  contato: churnRiskContactSchema.nullable(),
  // High band only: 2 business days after the start of the high run
  // (question 20).
  prazoContato: z.iso.date().nullable(),
  contatoAtrasado: z.boolean(),
});

export const churnRiskListSchema = z.object({
  calculadoEm: z.iso.datetime({ offset: true }).nullable(),
  segmentos: z.array(z.string()),
  vendedores: z.array(
    z.object({ codigoVendedor: z.string(), nome: z.string().nullable() }),
  ),
  itens: z.array(churnRiskListItemSchema),
});

export const churnRiskContactProblemSchema = z.object({
  status: z.literal(409),
  codigo: z.enum(["CONTATO_JA_REGISTRADO", "RISCO_DESATUALIZADO"]),
});

// The body of POST /clientes-em-risco/{riscoId}/contato.
export type RecordContactInput = {
  resultado: ChurnContactOutcome;
  proximaAcao: string;
};

// The filters of the page address; absent or empty is no filter.
export type ChurnRiskListFilters = {
  vendedor?: string;
  segmento?: string;
};

// GERENTE and FINANCEIRO see every portfolio; VENDEDOR only their own.
export type ChurnRiskScope = "all" | "assigned";

export type ChurnContactOutcome = z.infer<typeof churnContactOutcomeSchema>;
export type ChurnRiskContact = z.infer<typeof churnRiskContactSchema>;
export type ChurnRiskListItem = z.infer<typeof churnRiskListItemSchema>;
export type ChurnRiskList = z.infer<typeof churnRiskListSchema>;
export type ChurnRiskSeller = ChurnRiskList["vendedores"][number];
