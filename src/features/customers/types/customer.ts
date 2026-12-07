import { z } from "zod";

// Copied from the BACK-05 contract: openapi.json of backend-pta-squad-safira,
// branch feat/customersApi, commit b4c889c. Keep in sync with it.

export const clientStatusSchema = z.enum(["ATIVO", "BLOQUEADO", "INATIVO"]);

export const customerListItemSchema = z.object({
  id: z.uuid(),
  codigoErp: z.string(),
  razaoSocial: z.string(),
  cnpj: z.string(),
  cidade: z.string(),
  uf: z.string(),
  status: clientStatusSchema,
  codigoVendedor: z.string(),
  vendedorNome: z.string().nullable(),
  limiteDisponivelCentavos: z.int(),
});

export const customerPageSchema = z.object({
  itens: z.array(customerListItemSchema),
  total: z.int().min(0),
  pagina: z.int().min(1),
  tamanhoPagina: z.int().min(1),
});

export const creditPositionSchema = z.object({
  limiteCreditoCentavos: z.int(),
  emAbertoCentavos: z.int(),
  vencidoCentavos: z.int(),
  // BACK-07: orders sent and not billed yet, already deducted from
  // limiteDisponivelCentavos.
  pedidosNaoFaturadosCentavos: z.int(),
  limiteDisponivelCentavos: z.int(),
});

export const overdueReceivableSchema = z.object({
  numero: z.string(),
  parcela: z.int(),
  valorCentavos: z.int(),
  vencimento: z.iso.date(),
  diasEmAtraso: z.int(),
});

// The client's latest churn risk, any band (S3T05 contract, backend PR #48,
// merged into develop as commit 948f349); null until one is calculated.
export const customerChurnRiskSchema = z.object({
  faixa: z.enum(["ALTO", "MEDIO", "BAIXO"]),
  motivoPrincipal: z.string(),
  calculadoEm: z.iso.datetime({ offset: true }),
});

export const customerProfileSchema = z.object({
  id: z.uuid(),
  codigoErp: z.string(),
  razaoSocial: z.string(),
  cnpj: z.string(),
  cidade: z.string(),
  uf: z.string(),
  segmento: z.string(),
  status: clientStatusSchema,
  codigoVendedor: z.string(),
  vendedorNome: z.string().nullable(),
  credito: creditPositionSchema,
  titulosVencidos: z.array(overdueReceivableSchema),
  ultimoPedidoEm: z.iso.datetime({ offset: true }).nullable(),
  risco: customerChurnRiskSchema.nullable(),
  ultimaSincronizacao: z.object({
    clientesEm: z.iso.datetime({ offset: true }).nullable(),
    titulosEm: z.iso.datetime({ offset: true }).nullable(),
  }),
});

// The client's orders in the portal: GET /pedidos?clienteId=<id> (BACK-10),
// from openapi.json of backend-pta-squad-safira, PR #41, merged into develop
// as commit eee775b, and implemented by #43 (commit 1212bb0). Only the fields the profile shows; Zod
// drops the others. Keep in sync with it and with the order list schema of
// features/orders (a feature does not import another).
export const customerOrderSchema = z.object({
  id: z.uuid(),
  numero: z.int().min(1),
  criadoEm: z.iso.datetime({ offset: true }),
  status: z.enum([
    "RASCUNHO",
    "ENVIANDO",
    "ENVIADO_AO_ERP",
    "ERRO_DE_ENVIO",
    "BLOQUEADO_POR_CREDITO",
    "AGUARDANDO_FINANCEIRO",
    "APROVADO",
    "RECUSADO",
  ]),
  totalCentavos: z.int().min(0),
});

export const customerOrderPageSchema = z.object({
  itens: z.array(customerOrderSchema),
  total: z.int().min(0),
  pagina: z.int().min(1),
  tamanhoPagina: z.int().min(1),
});

export type CustomerOrder = z.infer<typeof customerOrderSchema>;
export type CustomerOrderPage = z.infer<typeof customerOrderPageSchema>;
export type ClientStatus = z.infer<typeof clientStatusSchema>;
export type CustomerListItem = z.infer<typeof customerListItemSchema>;
export type CustomerPage = z.infer<typeof customerPageSchema>;
export type CreditPosition = z.infer<typeof creditPositionSchema>;
export type OverdueReceivable = z.infer<typeof overdueReceivableSchema>;
export type CustomerChurnRisk = z.infer<typeof customerChurnRiskSchema>;
export type CustomerProfile = z.infer<typeof customerProfileSchema>;
