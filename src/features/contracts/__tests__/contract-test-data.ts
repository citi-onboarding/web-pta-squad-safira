import type {
  ContractList,
  ContractListItem,
} from "@/shared/lib/contract-list";

import type { ContractDetail } from "../types/contracts";

// Shapes of `ContractList`, `ContractListItem`, and `ContractDetail` in
// openapi.json of backend-pta-squad-safira (develop, commit 088715e). The
// four contracts follow the S3T01 seed (notice period of 30 days, ends 90,
// 40, and 25 days ahead and 10 days ago), seen on 09/12/2026, in the
// server's order: the nearest notice deadline first.

export const CLIENT_C9001 = {
  id: "20000000-0000-4000-8000-000000000001",
  codigoErp: "C9001",
  razaoSocial: "Comercial Jaçanã Ltda",
};

export const CLIENT_C9002 = {
  id: "20000000-0000-4000-8000-000000000002",
  codigoErp: "C9002",
  razaoSocial: "Construtora Escarpa S.A.",
};

export function contractItem(
  overrides: Partial<ContractListItem> = {},
): ContractListItem {
  return {
    id: "30000000-0000-4000-8000-000000000001",
    numero: "CT-SEED-01",
    cliente: CLIENT_C9002,
    inicio: "2026-03-09",
    fim: "2027-03-09",
    avisoPrevioDias: 30,
    antecedenciaAvisoDias: 30,
    renovacaoAutomatica: false,
    temAditivo: false,
    dataLimiteAviso: "2027-02-07",
    situacao: "EM_DIA",
    diasAteDataLimite: 60,
    avisoTratadoEm: null,
    avisoTratadoPorNome: null,
    ...overrides,
  };
}

export const seedContracts: ContractListItem[] = [
  contractItem({
    id: "30000000-0000-4000-8000-000000000004",
    numero: "CT-SEED-04",
    cliente: CLIENT_C9001,
    inicio: "2025-11-29",
    fim: "2026-11-29",
    dataLimiteAviso: "2026-10-30",
    situacao: "VENCIDO",
    diasAteDataLimite: -40,
  }),
  contractItem({
    id: "30000000-0000-4000-8000-000000000003",
    numero: "CT-SEED-03",
    inicio: "2026-01-03",
    fim: "2027-01-03",
    dataLimiteAviso: "2026-12-04",
    situacao: "PRAZO_DE_AVISO_VENCIDO",
    diasAteDataLimite: -5,
  }),
  contractItem({
    id: "30000000-0000-4000-8000-000000000002",
    numero: "CT-SEED-02",
    inicio: "2026-01-18",
    fim: "2027-01-18",
    dataLimiteAviso: "2026-12-19",
    situacao: "AVISAR",
    diasAteDataLimite: 10,
  }),
  contractItem(),
];

// The list as the server answers it; the summary counts every status.
export function contractList(
  contratos: ContractListItem[] = seedContracts,
): ContractList {
  const count = (situacao: ContractListItem["situacao"]) =>
    contratos.filter((contract) => contract.situacao === situacao).length;
  return {
    contratos,
    resumo: {
      emDia: count("EM_DIA"),
      avisar: count("AVISAR"),
      prazoDeAvisoVencido: count("PRAZO_DE_AVISO_VENCIDO"),
      vencido: count("VENCIDO"),
    },
  };
}

// `count` contracts of one status, numbered from CT-001.
export function manyContracts(count: number): ContractListItem[] {
  return Array.from({ length: count }, (_, index) => {
    const number = String(index + 1).padStart(3, "0");
    return contractItem({
      id: `30000000-0000-4000-8000-000000000${number}`,
      numero: `CT-${number}`,
    });
  });
}

export function contractDetail(
  overrides: Partial<ContractDetail> = {},
): ContractDetail {
  return {
    ...contractItem(),
    prazoPagamentoDias: null,
    volumeMinimoCentavos: null,
    arquivo: "CT-SEED-01.pdf",
    documentoId: null,
    criadoEm: "2026-12-09T13:00:00.000Z",
    ...overrides,
  };
}

// A page of GET /clientes with the two seed clients the form searches.
export function clientPage() {
  const client = (
    base: typeof CLIENT_C9001,
    cnpj: string,
    status: "ATIVO" | "BLOQUEADO",
  ) => ({
    ...base,
    cnpj,
    cidade: "Recife",
    uf: "PE",
    status,
    codigoVendedor: "Patrícia Lins",
    vendedorNome: "Patrícia Lins",
    limiteDisponivelCentavos: 1_000_000,
  });
  return {
    itens: [
      client(CLIENT_C9001, "11222333000181", "ATIVO"),
      client(CLIENT_C9002, "44555666000199", "BLOQUEADO"),
    ],
    total: 2,
    pagina: 1,
    tamanhoPagina: 60,
  };
}
