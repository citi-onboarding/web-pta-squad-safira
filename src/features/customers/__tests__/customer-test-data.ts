import { createApiClient } from "@/shared/lib/api/create-client";

import type {
  CustomerListItem,
  CustomerOrder,
  CustomerOrderPage,
  CustomerPage,
  CustomerProfile,
} from "../types/customer";

export const API_URL = "http://api.test";

// Create the client inside each test: it captures `fetch` when created, and
// MSW only replaces `fetch` once the test server is listening.
export function createTestClient() {
  return createApiClient({ baseUrl: API_URL });
}

// Shapes follow the BACK-05 contract (openapi.json, commit b4c889c).
export const exemplo: CustomerListItem = {
  id: "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c",
  codigoErp: "C9001",
  razaoSocial: "Construtora Exemplo Ltda",
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  status: "ATIVO",
  codigoVendedor: "V01",
  vendedorNome: "Patrícia Lima",
  limiteDisponivelCentavos: 1_200_000,
};

export const acimaDoLimite: CustomerListItem = {
  id: "5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f",
  codigoErp: "C0044",
  razaoSocial: "Distribuidora Acima do Limite SA",
  cnpj: "44555666000199",
  cidade: "Caruaru",
  uf: "PE",
  status: "BLOQUEADO",
  codigoVendedor: "V09",
  vendedorNome: null,
  limiteDisponivelCentavos: -250_000,
};

export function customerPage(
  itens: CustomerListItem[] = [exemplo, acimaDoLimite],
  total = itens.length,
): CustomerPage {
  return { itens, total, pagina: 1, tamanhoPagina: 60 };
}

export function customerProfile(
  overrides: Partial<CustomerProfile> = {},
): CustomerProfile {
  return {
    id: exemplo.id,
    codigoErp: "C9001",
    razaoSocial: "Construtora Exemplo Ltda",
    cnpj: "11222333000181",
    cidade: "Recife",
    uf: "PE",
    segmento: "Construtora",
    status: "ATIVO",
    codigoVendedor: "V01",
    vendedorNome: "Patrícia Lima",
    contratoVencidoEm: null,
    credito: {
      limiteCreditoCentavos: 2_000_000,
      emAbertoCentavos: 500_000,
      vencidoCentavos: 300_000,
      pedidosNaoFaturadosCentavos: 0,
      limiteDisponivelCentavos: 1_200_000,
    },
    titulosVencidos: [
      {
        numero: "NF-1201",
        parcela: 2,
        valorCentavos: 300_000,
        vencimento: "2026-11-17",
        diasEmAtraso: 10,
      },
    ],
    ultimoPedidoEm: null,
    // S3T05 contract (backend PR #48, 948f349): no risk calculated yet.
    risco: null,
    // 10:00 in Recife.
    ultimaSincronizacao: {
      clientesEm: "2026-11-27T13:00:00.000Z",
      titulosEm: null,
    },
    ...overrides,
  };
}

// An order of the client in the portal (GET /pedidos?clienteId=, BACK-10 PR
// #41, commit e244b39): order `numero`, sent on 02/12/2026 14:10 in Recife.
export function customerOrder(
  numero: number,
  overrides: Partial<CustomerOrder> = {},
): CustomerOrder {
  return {
    id: `5c3d2e1f-0a9b-4c8d-8e7f-${String(numero).padStart(12, "0")}`,
    numero,
    criadoEm: "2026-12-02T17:10:00.000Z",
    status: "ENVIADO_AO_ERP",
    totalCentavos: 1_234_560,
    ...overrides,
  };
}

// The first page of the client's orders, of 25 as the contract says.
export function customerOrderPage(
  itens: CustomerOrder[],
  total = itens.length,
): CustomerOrderPage {
  return { itens, total, pagina: 1, tamanhoPagina: 25 };
}
