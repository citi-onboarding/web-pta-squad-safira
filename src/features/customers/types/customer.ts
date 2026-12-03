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
  ultimaSincronizacao: z.object({
    clientesEm: z.iso.datetime({ offset: true }).nullable(),
    titulosEm: z.iso.datetime({ offset: true }).nullable(),
  }),
});

export type ClientStatus = z.infer<typeof clientStatusSchema>;
export type CustomerListItem = z.infer<typeof customerListItemSchema>;
export type CustomerPage = z.infer<typeof customerPageSchema>;
export type CreditPosition = z.infer<typeof creditPositionSchema>;
export type OverdueReceivable = z.infer<typeof overdueReceivableSchema>;
export type CustomerProfile = z.infer<typeof customerProfileSchema>;
