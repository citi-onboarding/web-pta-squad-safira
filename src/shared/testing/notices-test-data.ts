import type { ContractListItem } from "@/shared/lib/contract-list";
import type { Notices, OrderWaitingForFinance } from "@/shared/lib/notices";

// GET /avisos (E03) as the backend change handle-contract-notices publishes it.

export function noticeContract(
  overrides: Partial<ContractListItem> = {},
): ContractListItem {
  return {
    id: "019a0000-0000-7000-8000-000000000201",
    numero: "CT-2026-014",
    cliente: {
      id: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
      codigoErp: "C9101",
      razaoSocial: "Alfa Materiais Ltda",
    },
    inicio: "2025-12-01",
    fim: "2027-01-31",
    avisoPrevioDias: 60,
    antecedenciaAvisoDias: 30,
    renovacaoAutomatica: true,
    temAditivo: false,
    dataLimiteAviso: "2026-12-02",
    situacao: "PRAZO_DE_AVISO_VENCIDO",
    diasAteDataLimite: -6,
    avisoTratadoEm: null,
    avisoTratadoPorNome: null,
    ...overrides,
  };
}

export function waitingOrder(
  overrides: Partial<OrderWaitingForFinance> = {},
): OrderWaitingForFinance {
  return {
    id: "019a0000-0000-7000-8000-000000000301",
    numero: 1042,
    cliente: {
      id: "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c",
      codigoErp: "C9104",
      razaoSocial: "Delta Construções Ltda",
    },
    vendedor: {
      id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
      nome: "Patrícia Lins",
    },
    totalCentavos: 123_456,
    aguardandoDesde: "2026-12-04T18:00:00.000Z",
    ...overrides,
  };
}

// Two contracts (one past its deadline, one to warn) and one order.
export function noticesList(
  contratos: ContractListItem[] = [
    noticeContract(),
    noticeContract({
      id: "019a0000-0000-7000-8000-000000000202",
      numero: "CT-2026-020",
      cliente: {
        id: "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c",
        codigoErp: "C9104",
        razaoSocial: "Delta Construções Ltda",
      },
      dataLimiteAviso: "2026-12-20",
      situacao: "AVISAR",
      diasAteDataLimite: 12,
    }),
  ],
  pedidos: OrderWaitingForFinance[] = [waitingOrder()],
): Notices {
  return { contratos, pedidos };
}
