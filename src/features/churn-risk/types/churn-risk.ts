import { z } from "zod";

// Copied from the S3T05 contract: openapi.json of backend-pta-squad-safira,
// PR #48, merged into develop as commit 948f349 (ChurnRiskList,
// ChurnRiskListItem, ChurnRiskContactProblem). Keep in sync with it.

export const churnRiskContactSchema = z.object({
  em: z.iso.datetime({ offset: true }),
  porNome: z.string(),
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
  // High band only: 5 business days after the start of the high run.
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

// The filters of the page address; absent or empty is no filter.
export type ChurnRiskFilters = {
  vendedor?: string;
  segmento?: string;
};

// GERENTE and FINANCEIRO see every portfolio; VENDEDOR only their own.
export type ChurnRiskScope = "all" | "assigned";

export type ChurnRiskContact = z.infer<typeof churnRiskContactSchema>;
export type ChurnRiskListItem = z.infer<typeof churnRiskListItemSchema>;
export type ChurnRiskList = z.infer<typeof churnRiskListSchema>;
export type ChurnRiskSeller = ChurnRiskList["vendedores"][number];
