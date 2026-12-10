import { createApiClient } from "@/shared/lib/api/create-client";

import type {
  Order,
  OrderItem,
  OrderListItem,
  OrderListPage,
  OrderStatus,
  ProductListItem,
  ProductPage,
} from "../types/orders";

export const API_URL = "http://api.test";

// Create the client inside each test: it captures `fetch` when created, and
// MSW only replaces `fetch` once the test server is listening.
export function createTestClient() {
  return createApiClient({ baseUrl: API_URL });
}

// Shapes follow the BACK-06 contract (openapi.json, develop 3970e60).
export const CLIENTE_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
export const ORDER_ID = "5c3d2e1f-0a9b-4c8d-8e7f-6a5b4c3d0012";
export const USER_ID = "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f";

export const cabo: ProductListItem = {
  id: "7b2e4d3f-9c8e-4f6a-8b1c-2d3e4f5a0001",
  codigoErp: "P9001",
  descricao: "Cabo flexível 2,5 mm² 100 m",
  categoria: "Cabos",
  unidade: "rolo",
  precoTabelaCentavos: 28_990,
};

export const disjuntor: ProductListItem = {
  id: "7b2e4d3f-9c8e-4f6a-8b1c-2d3e4f5a0002",
  codigoErp: "P9002",
  descricao: "Disjuntor bipolar 32 A",
  categoria: "Proteção",
  unidade: "un",
  precoTabelaCentavos: 4_750,
};

// Product number `index` (P1000 + index), for long lists.
export function product(index: number): ProductListItem {
  return {
    id: `7b2e4d3f-9c8e-4f6a-8b1c-2d3e4f5a${String(1000 + index).padStart(4, "0")}`,
    codigoErp: `P${String(1000 + index)}`,
    descricao: `Produto ${String(index)}`,
    categoria: "Diversos",
    unidade: "un",
    precoTabelaCentavos: 1_000,
  };
}

export function productPage(itens: ProductListItem[] = [cabo, disjuntor]) {
  return {
    itens,
    total: itens.length,
    pagina: 1,
    tamanhoPagina: 20,
  } satisfies ProductPage;
}

// An order line as the API answers it, priced from the product table.
export function line(item: ProductListItem, quantidade: number): OrderItem {
  return {
    produtoId: item.id,
    codigoErp: item.codigoErp,
    descricao: item.descricao,
    unidade: item.unidade,
    quantidade,
    precoUnitarioCentavos: item.precoTabelaCentavos,
    subtotalCentavos: quantidade * item.precoTabelaCentavos,
  };
}

type OrderOverrides = Partial<Omit<Order, "credito">> & {
  limiteDisponivelCentavos?: number;
  pedidosNaoFaturadosCentavos?: number;
};

// A draft of Construtora Exemplo Ltda with R$ 12.000,00 available. The totals
// follow the lines unless the test overrides them, as the API would.
export function order(overrides: OrderOverrides = {}): Order {
  const {
    limiteDisponivelCentavos = 1_200_000,
    pedidosNaoFaturadosCentavos = 0,
    ...rest
  } = overrides;
  const itens = rest.itens ?? [];
  const totalCentavos =
    rest.totalCentavos ??
    itens.reduce((total, item) => total + item.subtotalCentavos, 0);

  return {
    id: ORDER_ID,
    numero: 12,
    status: "RASCUNHO",
    cliente: {
      id: CLIENTE_ID,
      codigoErp: "C9001",
      razaoSocial: "Construtora Exemplo Ltda",
      status: "ATIVO",
      contratoVencidoEm: null,
    },
    vendedor: { codigoVendedor: "Patrícia Lins", nome: "Patrícia Lins" },
    criadoPor: { id: USER_ID, nome: "Patrícia Lins" },
    numeroErp: null,
    credito: {
      limiteCreditoCentavos: 2_000_000,
      emAbertoCentavos: 500_000,
      vencidoCentavos:
        2_000_000 -
        500_000 -
        pedidosNaoFaturadosCentavos -
        limiteDisponivelCentavos,
      pedidosNaoFaturadosCentavos,
      limiteDisponivelCentavos,
    },
    disponivelAposPedidoCentavos: limiteDisponivelCentavos - totalCentavos,
    historico: [
      {
        de: null,
        para: "RASCUNHO",
        usuario: { id: USER_ID, nome: "Patrícia Lins" },
        motivo: null,
        em: "2026-12-01T17:00:00.000Z",
      },
    ],
    criadoEm: "2026-12-01T17:00:00.000Z",
    // 14:05 in Recife.
    atualizadoEm: "2026-12-01T17:05:00.000Z",
    ...rest,
    itens,
    totalCentavos,
  };
}

// The order the API answers after saving these lines.
export function savedOrder(
  base: Order,
  itens: OrderItem[],
  status: OrderStatus = "RASCUNHO",
): Order {
  const totalCentavos = itens.reduce(
    (total, item) => total + item.subtotalCentavos,
    0,
  );
  return {
    ...base,
    status,
    itens,
    totalCentavos,
    disponivelAposPedidoCentavos:
      base.credito.limiteDisponivelCentavos - totalCentavos,
    atualizadoEm: "2026-12-01T17:08:00.000Z",
  };
}

export function problem(status: 409 | 422, codigo: string, produtoId?: string) {
  return {
    type: "https://distrilux.dev/problems/x",
    title: status === 409 ? "Conflict" : "Unprocessable Content",
    status,
    detail: "English detail for developers.",
    instance: "/pedidos",
    requestId: "req-1",
    codigo,
    ...(produtoId === undefined ? {} : { produtoId }),
  };
}

// A refusal of POST /pedidos/{id}/enviar (BACK-08), with the fields of its code.
export function submissionProblem(
  status: 409 | 422 | 502 | 503,
  codigo: string,
  fields: Record<string, unknown> = {},
) {
  return {
    type: "https://distrilux.dev/problems/x",
    title: "Problem",
    status,
    detail: "English detail for developers.",
    instance: `/pedidos/${ORDER_ID}/enviar`,
    requestId: "req-1",
    codigo,
    ...fields,
  };
}

// A history entry, newest first as the API lists them.
export function statusChange(
  para: OrderStatus,
  em: string,
  de: OrderStatus | null = "RASCUNHO",
) {
  return {
    de,
    para,
    usuario: { id: USER_ID, nome: "Patrícia Lins" },
    motivo: null,
    em,
  };
}

// An ISO time `minutes` before now.
export function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

// An order of the list (GET /pedidos, BACK-10 PR #41, commit f3a0bcd): order
// 12 of Construtora Exemplo Ltda, created on 02/12/2026 14:10 in Recife and
// sent with ERP number P-1001.
export function orderListItem(
  overrides: Partial<OrderListItem> = {},
): OrderListItem {
  return {
    id: ORDER_ID,
    numero: 12,
    cliente: {
      id: CLIENTE_ID,
      codigoErp: "C9001",
      razaoSocial: "Construtora Exemplo Ltda",
    },
    vendedor: { codigoVendedor: "Patrícia Lins", nome: "Patrícia Lins" },
    criadoEm: "2026-12-02T17:10:00.000Z",
    status: "ENVIADO_AO_ERP",
    numeroErp: "P-1001",
    totalCentavos: 1_234_560,
    criadoPor: { id: USER_ID, nome: "Patrícia Lins" },
    ...overrides,
  };
}

// Order `numero` of the list, with an id of its own.
export function listedOrder(
  numero: number,
  overrides: Partial<OrderListItem> = {},
): OrderListItem {
  return orderListItem({
    id: `5c3d2e1f-0a9b-4c8d-8e7f-${String(numero).padStart(12, "0")}`,
    numero,
    ...overrides,
  });
}

// A page of GET /pedidos, always of 25 as the contract says.
export function orderListPage(
  itens: OrderListItem[] = [orderListItem()],
  total = itens.length,
  pagina = 1,
): OrderListPage {
  return { itens, total, pagina, tamanhoPagina: 25 };
}

export const CONTRACT_WARNING =
  "Contrato do cliente vencido em 09/12/2026. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial.";

// A client whose contract the server says expired on 09/12/2026.
export function withExpiredContract(overrides: OrderOverrides = {}): Order {
  const base = order(overrides);
  return {
    ...base,
    cliente: { ...base.cliente, contratoVencidoEm: "2026-12-09" },
  };
}
