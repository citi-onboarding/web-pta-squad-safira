import { createApiClient } from "@/shared/lib/api/create-client";

import type {
  ChurnRiskContact,
  ChurnRiskList,
  ChurnRiskListItem,
} from "../types/churn-risk";

export const API_URL = "http://api.test";

// Create the client inside each test: it captures `fetch` when created, and
// MSW only replaces `fetch` once the test server is listening.
export function createTestClient() {
  return createApiClient({ baseUrl: API_URL });
}

// Shapes follow the S3T05 contract: openapi.json of backend-pta-squad-safira,
// PR #48 (948f349), with the DistriLux answer to question 20 of PR #62,
// merged into develop as commit 94ac0d0.

// 06:00 of 07/12/2026 in Recife.
export const CALCULADO_EM = "2026-12-07T09:00:00.000Z";

export const RISCO_ALTO_ID = "019a0000-0000-7000-8000-000000000101";
export const RISCO_MEDIO_ID = "019a0000-0000-7000-8000-000000000102";
export const CLIENTE_ALTO_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
export const CLIENTE_MEDIO_ID = "019a0000-0000-7000-8000-000000000003";

// 10:30 of 08/12/2026 in Recife, after the calculation: a contact recorded on
// the current calculation.
export const CONTATO_EM = "2026-12-08T13:30:00.000Z";

export function currentContact(
  overrides: Partial<ChurnRiskContact> = {},
): ChurnRiskContact {
  return {
    em: CONTATO_EM,
    porNome: "Fernanda Cavalcanti",
    resultado: "VAI_VOLTAR_A_COMPRAR",
    proximaAcao: "Ligar na segunda para fechar o pedido.",
    ...overrides,
  };
}

export function highRisk(
  overrides: Partial<ChurnRiskListItem> = {},
): ChurnRiskListItem {
  return {
    riscoId: RISCO_ALTO_ID,
    cliente: {
      id: CLIENTE_ALTO_ID,
      codigoErp: "C9001",
      razaoSocial: "Construtora Exemplo Ltda",
      segmento: "Construtora",
    },
    codigoVendedor: "Patrícia Lins",
    vendedorNome: "Patrícia",
    faixa: "ALTO",
    motivoPrincipal: "Está há 75 dias sem comprar.",
    calculadoEm: CALCULADO_EM,
    ultimaCompraEm: "2026-09-23",
    faturamento12MesesCentavos: 4_830_000,
    contato: null,
    prazoContato: "2026-12-09",
    contatoAtrasado: false,
    ...overrides,
  };
}

export function mediumRisk(
  overrides: Partial<ChurnRiskListItem> = {},
): ChurnRiskListItem {
  return {
    riscoId: RISCO_MEDIO_ID,
    cliente: {
      id: CLIENTE_MEDIO_ID,
      codigoErp: "C9003",
      razaoSocial: "Elétrica Exemplo Ltda",
      segmento: "Revenda",
    },
    codigoVendedor: "Juliana Freitas",
    vendedorNome: "Juliana",
    faixa: "MEDIO",
    motivoPrincipal: "Comprou 35% menos neste semestre.",
    calculadoEm: CALCULADO_EM,
    ultimaCompraEm: "2026-11-10",
    faturamento12MesesCentavos: 1_870_000,
    contato: null,
    prazoContato: null,
    contatoAtrasado: false,
    ...overrides,
  };
}

export function riskList(
  itens: ChurnRiskListItem[] = [highRisk(), mediumRisk()],
  overrides: Partial<ChurnRiskList> = {},
): ChurnRiskList {
  return {
    calculadoEm: CALCULADO_EM,
    segmentos: ["Construtora", "Revenda"],
    vendedores: [
      { codigoVendedor: "Juliana Freitas", nome: "Juliana" },
      { codigoVendedor: "Patrícia Lins", nome: "Patrícia" },
    ],
    itens,
    ...overrides,
  };
}

// The RFC 9457 answer of a refused contact (ChurnRiskContactProblem).
export function contactProblem(
  codigo: "CONTATO_JA_REGISTRADO" | "RISCO_DESATUALIZADO",
  riscoId = RISCO_ALTO_ID,
) {
  return {
    type: "https://distrilux.dev/problems/churn-risk-contact",
    title: "Conflict",
    status: 409,
    detail: "Refused.",
    instance: `/clientes-em-risco/${riscoId}/contato`,
    requestId: "test-request",
    codigo,
  };
}
