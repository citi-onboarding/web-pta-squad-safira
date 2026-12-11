import { z } from "zod";

import {
  productListItemSchema,
  productPageSchema,
} from "@/shared/lib/product-catalog";

// Copied from the BACK-06 contract: openapi.json of backend-pta-squad-safira,
// branch develop, commit 3970e60 (the file last changed in caff015). Keep in
// sync with it.

export const orderStatusSchema = z.enum([
  "RASCUNHO",
  "ENVIANDO",
  "ENVIADO_AO_ERP",
  "ERRO_DE_ENVIO",
  "BLOQUEADO_POR_CREDITO",
  "AGUARDANDO_FINANCEIRO",
  "APROVADO",
  "RECUSADO",
]);

export const orderCreditSchema = z.object({
  limiteCreditoCentavos: z.int(),
  emAbertoCentavos: z.int(),
  vencidoCentavos: z.int(),
  // BACK-07: orders sent and not billed yet, already deducted from
  // limiteDisponivelCentavos.
  pedidosNaoFaturadosCentavos: z.int(),
  limiteDisponivelCentavos: z.int(),
});

export const orderItemSchema = z.object({
  produtoId: z.uuid(),
  codigoErp: z.string(),
  descricao: z.string(),
  unidade: z.string(),
  quantidade: z.int().min(1),
  precoUnitarioCentavos: z.int().min(0),
  subtotalCentavos: z.int().min(0),
});

const userRefSchema = z.object({ id: z.uuid(), nome: z.string() });

export const orderStatusChangeSchema = z.object({
  de: orderStatusSchema.nullable(),
  para: orderStatusSchema,
  usuario: userRefSchema,
  motivo: z.string().nullable(),
  em: z.iso.datetime({ offset: true }),
});

export const orderSchema = z.object({
  id: z.uuid(),
  numero: z.int().min(1),
  status: orderStatusSchema,
  cliente: z.object({
    id: z.uuid(),
    codigoErp: z.string(),
    razaoSocial: z.string(),
    status: z.enum(["ATIVO", "BLOQUEADO", "INATIVO"]),
    // Backend develop 339410f (#64/#65): the day the contract expired, or
    // null. The server computes it; the portal never compares dates.
    contratoVencidoEm: z.iso.date().nullable(),
  }),
  vendedor: z.object({
    codigoVendedor: z.string(),
    nome: z.string().nullable(),
  }),
  criadoPor: userRefSchema,
  itens: z.array(orderItemSchema),
  totalCentavos: z.int().min(0),
  numeroErp: z.string().nullable(),
  credito: orderCreditSchema,
  disponivelAposPedidoCentavos: z.int(),
  historico: z.array(orderStatusChangeSchema),
  criadoEm: z.iso.datetime({ offset: true }),
  atualizadoEm: z.iso.datetime({ offset: true }),
});

// The body of a 409 or 422 of the order routes. Only `codigo` and
// `produtoId` matter to the screen; `detail` is English for developers.
export const orderProblemSchema = z.object({
  status: z.number(),
  codigo: z.enum([
    "CLIENTE_BLOQUEADO",
    "CLIENTE_INATIVO",
    "QUANTIDADE_INVALIDA",
    "LIMITE_DE_ITENS",
    "PRODUTO_INATIVO",
    "PRODUTO_NAO_ENCONTRADO",
    "VALOR_ACIMA_DO_PERMITIDO",
    "STATUS_NAO_EDITAVEL",
  ]),
  produtoId: z.uuid().optional(),
});

// The answers of POST /pedidos/{id}/enviar (BACK-08, PR #37 of
// backend-pta-squad-safira, commit a971c60). The 200 is `OrderSubmitted`:
// always in ENVIADO_AO_ERP with its ERP number, also for an order already
// sent. PRECOS_MUDARAM may list no item when only the confirmed total is out
// of date. The screen reads `codigo`, never `detail`.
export const orderSubmittedSchema = orderSchema.extend({
  status: z.literal("ENVIADO_AO_ERP"),
  numeroErp: z.string().min(1),
});

const submissionProblemBase = { status: z.number() };

export const submissionProblemSchema = z.discriminatedUnion("codigo", [
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("JA_EM_ENVIO"),
    statusPedido: z.literal("ENVIANDO"),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("ENVIO_NAO_PERMITIDO"),
    statusPedido: z.enum(["AGUARDANDO_FINANCEIRO", "APROVADO", "RECUSADO"]),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("PRECOS_MUDARAM"),
    itens: z.array(
      z.object({
        produto: z.string().min(1),
        antesCentavos: z.int().min(0),
        agoraCentavos: z.int().min(0),
      }),
    ),
    totalAnteriorCentavos: z.int().min(0),
    novoTotalCentavos: z.int().min(0),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("CREDITO_INSUFICIENTE"),
    // Only the available limit is shown, so the other credit fields may be
    // missing without hiding why the order was blocked.
    credito: orderCreditSchema
      .partial()
      .required({ limiteDisponivelCentavos: true }),
    totalCentavos: z.int().min(0),
    excedenteCentavos: z.int().min(0),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("CLIENTE_NAO_ATIVO"),
    statusCliente: z.enum(["BLOQUEADO", "INATIVO", "NAO_ENCONTRADO"]),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("ERP_RECUSOU"),
    motivo: z.string().min(1),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("ERRO_DE_ENVIO"),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("CREDITO_NAO_CONFERIDO"),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("PRECOS_NAO_CONFERIDOS"),
  }),
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("PRODUTO_INDISPONIVEL"),
    // `produto` is the ERP code; `descricao` the name.
    produtos: z
      .array(
        z.object({
          produto: z.string().min(1),
          descricao: z.string().min(1),
        }),
      )
      .min(1),
  }),
  // Backend develop 339410f (#64/#65).
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("CONTRATO_VENCIDO"),
    contratoVencidoEm: z.iso.date(),
  }),
  // Provisional name in BACK-08; the behavior is final.
  z.object({
    ...submissionProblemBase,
    codigo: z.literal("PEDIDO_SEM_ITENS"),
  }),
]);

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type SubmissionProblem = z.infer<typeof submissionProblemSchema>;
// A product of the catalog: the shared catalog shape (ADR-003).
export type ProductListItem = z.infer<typeof productListItemSchema>;
export type ProductPage = z.infer<typeof productPageSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type OrderStatusChange = z.infer<typeof orderStatusChangeSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderProblem = z.infer<typeof orderProblemSchema>;
export type OrderItemLine = { produtoId: string; quantidade: number };

// GET /pedidos/vendedores (BACK-10): the contract of PR #41, merged into
// develop of backend-pta-squad-safira as commit eee775b, implemented by #43
// (commit 1212bb0). Keep in sync with it.
export const orderSellerSchema = z.object({
  codigoVendedor: z.string(),
  nome: z.string().nullable(),
});

export const orderSellersSchema = z.array(orderSellerSchema);

export type OrderSeller = z.infer<typeof orderSellerSchema>;

// The order list of GET /pedidos, copied from the BACK-10 contract:
// openapi.json of backend-pta-squad-safira, PR #41, merged into develop as
// commit eee775b. Keep in sync with it. The server sorts it, newest first.
export const orderListItemSchema = z.object({
  id: z.uuid(),
  numero: z.int().min(1),
  cliente: z.object({
    id: z.uuid(),
    codigoErp: z.string(),
    razaoSocial: z.string(),
  }),
  vendedor: orderSellerSchema,
  criadoEm: z.iso.datetime({ offset: true }),
  status: orderStatusSchema,
  numeroErp: z.string().nullable(),
  totalCentavos: z.int().min(0),
  criadoPor: userRefSchema,
});

export const orderListPageSchema = z.object({
  itens: z.array(orderListItemSchema),
  total: z.int().min(0),
  pagina: z.int().min(1),
  tamanhoPagina: z.int().min(1),
});

export type OrderListItem = z.infer<typeof orderListItemSchema>;
export type OrderListPage = z.infer<typeof orderListPageSchema>;

// The longest client term the contract accepts in `cliente` (BACK-10, PR #41);
// a longer one answers 400.
export const CLIENT_TERM_MAX_LENGTH = 100;
// The longest `vendedor` the contract accepts (BACK-10, PR #41, eee775b).
export const SELLER_CODE_MAX_LENGTH = 100;

// What the list asks for. An empty `busca` (sent to the API as `cliente`)
// and a `null` status mean "no filter"; the page starts at 1.
export type OrderListFilters = {
  busca: string;
  status: OrderStatus | null;
  vendedor?: string;
  pagina: number;
};
