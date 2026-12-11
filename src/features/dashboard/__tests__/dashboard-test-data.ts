import type {
  ContractList,
  ContractListItem,
} from "@/shared/lib/contract-list";

import type {
  OverdueClient,
  OverdueClientList,
  WeeklySummary,
} from "../types/dashboard";

export const SERVER_DATE = "Tue, 08 Dec 2026 15:00:00 GMT";

export const DELTA_ID = "0f8b3c2a-1d4e-4f5a-8b9c-0d1e2f3a4b5c";
export const ALFA_ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

const DAY_MS = 86_400_000;

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function weekContaining(date: string) {
  const sinceMonday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const inicio = addDays(date, -sinceMonday);
  return { inicio, fim: addDays(inicio, 6) };
}

export function weeklySummary(
  overrides: Partial<WeeklySummary> = {},
  date = "2026-12-08",
): WeeklySummary {
  const semana = weekContaining(date);
  return {
    semana,
    vendasCentavos: 112_500,
    semanaAnterior: {
      inicio: addDays(semana.inicio, -7),
      fim: addDays(semana.inicio, -1),
      vendasCentavos: 100_000,
    },
    variacaoPercentual: 12.5,
    porVendedor: [
      {
        codigoVendedor: "Patrícia Lins",
        vendedorNome: "Patrícia Lins",
        vendasCentavos: 80_000,
      },
      {
        codigoVendedor: "Carlos Souza",
        vendedorNome: null,
        vendasCentavos: 32_500,
      },
    ],
    porUf: [
      { uf: "PE", vendasCentavos: 90_000 },
      { uf: "PB", vendasCentavos: 22_500 },
    ],
    clientesEmAtraso: { quantidade: 3, vencidoCentavos: 120_000 },
    clientesEmRisco: {
      alto: 2,
      medio: 3,
      calculadoEm: "2026-12-07T09:00:00.000Z",
    },
    ultimaSincronizacao: { titulosEm: "2026-12-08T13:00:00.000Z" },
    ...overrides,
  };
}

export function overdueClient(
  overrides: Partial<OverdueClient> = {},
): OverdueClient {
  return {
    cliente: {
      id: DELTA_ID,
      codigoErp: "C9104",
      razaoSocial: "Delta Construções Ltda",
    },
    codigoVendedor: "Carlos Souza",
    vendedorNome: null,
    vencidoCentavos: 50_000,
    maiorAtrasoDias: 30,
    ...overrides,
  };
}

export function overdueList(itens?: OverdueClient[]): OverdueClientList {
  return {
    itens: itens ?? [
      overdueClient(),
      overdueClient({
        cliente: {
          id: ALFA_ID,
          codigoErp: "C9101",
          razaoSocial: "Alfa Materiais Ltda",
        },
        codigoVendedor: "Patrícia Lins",
        vendedorNome: "Patrícia Lins",
        vencidoCentavos: 30_000,
        maiorAtrasoDias: 1,
      }),
    ],
  };
}

export function contract(
  overrides: Partial<ContractListItem> = {},
): ContractListItem {
  return {
    id: "019a0000-0000-7000-8000-000000000201",
    numero: "CT-2026-014",
    cliente: {
      id: ALFA_ID,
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

export function contractList(contratos?: ContractListItem[]): ContractList {
  const items = contratos ?? [
    contract(),
    contract({
      id: "019a0000-0000-7000-8000-000000000202",
      numero: "CT-2026-020",
      cliente: {
        id: DELTA_ID,
        codigoErp: "C9104",
        razaoSocial: "Delta Construções Ltda",
      },
      dataLimiteAviso: "2026-12-20",
      situacao: "AVISAR",
      diasAteDataLimite: 12,
    }),
    contract({
      id: "019a0000-0000-7000-8000-000000000203",
      numero: "CT-2026-031",
      dataLimiteAviso: "2027-05-01",
      situacao: "EM_DIA",
      diasAteDataLimite: 144,
    }),
  ];
  const count = (situacao: ContractListItem["situacao"]) =>
    items.filter((item) => item.situacao === situacao).length;
  return {
    contratos: items,
    resumo: {
      emDia: count("EM_DIA"),
      avisar: count("AVISAR"),
      prazoDeAvisoVencido: count("PRAZO_DE_AVISO_VENCIDO"),
      vencido: count("VENCIDO"),
    },
  };
}

export const deltaProfile = {
  id: DELTA_ID,
  codigoErp: "C9104",
  razaoSocial: "Delta Construções Ltda",
  cnpj: "11222333910400",
  cidade: "Recife",
  uf: "PE",
  segmento: "Construtora",
  status: "ATIVO",
  codigoVendedor: "Carlos Souza",
  vendedorNome: null,
  credito: {
    limiteCreditoCentavos: 2_000_000,
    emAbertoCentavos: 500_000,
    vencidoCentavos: 50_000,
    pedidosNaoFaturadosCentavos: 0,
    limiteDisponivelCentavos: 1_450_000,
  },
  titulosVencidos: [
    {
      numero: "NF-1201",
      parcela: 1,
      valorCentavos: 30_000,
      vencimento: "2026-11-08",
      diasEmAtraso: 30,
    },
    {
      numero: "NF-1201",
      parcela: 2,
      valorCentavos: 20_000,
      vencimento: "2026-11-23",
      diasEmAtraso: 15,
    },
  ],
  ultimoPedidoEm: null,
  risco: null,
  ultimaSincronizacao: {
    clientesEm: "2026-12-08T13:00:00.000Z",
    titulosEm: "2026-12-08T13:00:00.000Z",
  },
};
