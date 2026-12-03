import { z } from "zod";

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

export const productListItemSchema = z.object({
  id: z.uuid(),
  codigoErp: z.string(),
  descricao: z.string(),
  categoria: z.string(),
  unidade: z.string(),
  precoTabelaCentavos: z.int().min(0),
});

export const productPageSchema = z.object({
  itens: z.array(productListItemSchema),
  total: z.int().min(0),
  pagina: z.int().min(1),
  tamanhoPagina: z.int().min(1),
});

export const orderCreditSchema = z.object({
  limiteCreditoCentavos: z.int(),
  emAbertoCentavos: z.int(),
  vencidoCentavos: z.int(),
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

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type ProductListItem = z.infer<typeof productListItemSchema>;
export type ProductPage = z.infer<typeof productPageSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;
export type Order = z.infer<typeof orderSchema>;
export type OrderProblem = z.infer<typeof orderProblemSchema>;
export type OrderItemLine = { produtoId: string; quantidade: number };

// Keep the generated names for `api/get-orders.ts`, which FRONT-06 completes.
export const ordersSchema = orderSchema;
export type Orders = Order;
