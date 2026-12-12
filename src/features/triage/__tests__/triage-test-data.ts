import type {
  TriageOrder,
  TriageOrderItem,
  TriageResult,
} from "../types/triage";

// Any field of any shape of the result; each builder returns a whole result.
type ResultOverrides = Partial<Record<keyof TriageResult, unknown>>;

// Shapes of `TriageResult` and `TriageOrder` in openapi.json of
// backend-pta-squad-safira (develop, merge 9209252: IA-02 #58 and #61, IA-03
// contract #66). The texts of the steps and alerts follow the examples of
// that contract, in Portuguese as the server writes them.

export const TRIAGE_ID = "50000000-0000-4000-8000-000000000001";
export const ORDER_ID = "60000000-0000-4000-8000-000000000001";

export const JACANA = {
  id: "20000000-0000-4000-8000-000000000001",
  codigoErp: "C9001",
  razaoSocial: "Comercial Jaçanã Ltda",
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  codigoVendedor: "Patrícia Lins",
};

export const JACANA_FILHO = {
  id: "20000000-0000-4000-8000-000000000003",
  codigoErp: "C9003",
  razaoSocial: "Jaçanã Filho Materiais Elétricos",
  cnpj: "44555666000199",
  cidade: "Olinda",
  uf: "PE",
  codigoVendedor: "Carlos Souza",
};

// The client of the contract proposal (IA-04).
export const ESCARPA = {
  id: "20000000-0000-4000-8000-000000000002",
  codigoErp: "C9002",
  razaoSocial: "Construtora Escarpa S.A.",
  cnpj: "44555666000199",
  cidade: "Recife",
  uf: "PE",
  codigoVendedor: "Patrícia Lins",
};

export function chosenClient(
  base: typeof JACANA = JACANA,
  overrides: Partial<{
    status: "ATIVO" | "BLOQUEADO" | "INATIVO";
    naCarteira: boolean;
  }> = {},
) {
  return { ...base, status: "ATIVO" as const, naCarteira: true, ...overrides };
}

export const CABLE = {
  id: "70000000-0000-4000-8000-000000000001",
  codigoErp: "P1001",
  descricao: "Cabo flexível 2,5 mm² rolo 100 m",
  unidade: "RL",
  ativo: true,
  precoTabelaCentavos: 28_900,
};

export const SOCKET = {
  id: "70000000-0000-4000-8000-000000000002",
  codigoErp: "P2002",
  descricao: "Tomada 2P+T 10 A branca",
  unidade: "UN",
  ativo: true,
  precoTabelaCentavos: 1_250,
};

export const BREAKER = {
  id: "70000000-0000-4000-8000-000000000003",
  codigoErp: "P3003",
  descricao: "Disjuntor monopolar 20 A",
  unidade: "UN",
  ativo: true,
  precoTabelaCentavos: 2_390,
};

export function orderItem(
  overrides: Partial<TriageOrderItem> = {},
): TriageOrderItem {
  return {
    posicao: 0,
    trechos: ["10 UN Tomada 2P+T 10A"],
    produto: SOCKET,
    quantidade: 10,
    unidadeNoDocumento: "UN",
    precoNoDocumentoCentavos: null,
    situacao: "CONFERIDO",
    conversaoRolos: null,
    ...overrides,
  };
}

// One item of each status, as IA-03 describes them.
export const ITEMS_OF_EACH_STATUS: TriageOrderItem[] = [
  orderItem(),
  orderItem({
    posicao: 1,
    trechos: ["250 m cabo flexível 2,5"],
    produto: CABLE,
    quantidade: null,
    unidadeNoDocumento: "M",
    situacao: "REVISAR_UNIDADE",
    conversaoRolos: { metrosPedidos: 250, metrosPorRolo: 100, rolos: 3 },
  }),
  orderItem({
    posicao: 2,
    trechos: ["3 UN Disjuntor 20A", "2 UN Disjuntor 20 A"],
    produto: BREAKER,
    quantidade: 5,
    situacao: "CONFIRMAR_SOMA",
  }),
  orderItem({
    posicao: 3,
    trechos: ["4 UN Luminária hermética"],
    produto: null,
    quantidade: null,
    situacao: "SEM_CORRESPONDENCIA",
  }),
];

export function triageOrder(overrides: Partial<TriageOrder> = {}): TriageOrder {
  return {
    itens: ITEMS_OF_EACH_STATUS,
    alertas: [],
    totalErpCentavos: 24_450,
    limiteDisponivelCentavos: 1_250_000,
    temItemNoCatalogo: true,
    ...overrides,
  };
}

const STEPS = [
  { acao: "READ_DOCUMENT", detalhe: "O agente leu o PDF enviado." },
  {
    acao: "LOOK_UP_CUSTOMER",
    detalhe: "A busca do cliente pelo CNPJ encontrou 1 cliente.",
  },
  {
    acao: "CLASSIFY_DOCUMENT",
    detalhe: "O documento foi classificado como pedido.",
  },
];

// A pending order identified by CNPJ, in the salesperson's portfolio.
export function orderResult(overrides: ResultOverrides = {}): TriageResult {
  return {
    id: TRIAGE_ID,
    arquivo: "pedido-jacana.pdf",
    enviadoEm: "2026-12-09T13:00:00.000Z",
    identificacao: "CNPJ",
    cnpjNoDocumento: "11.222.333/0001-81",
    nomeNoDocumento: "Comercial Jaçanã",
    cliente: chosenClient(),
    candidatos: [],
    observacoes: [],
    alertas: [],
    passos: STEPS,
    pedido: triageOrder(),
    contrato: null,
    situacao: "AGUARDANDO_CONFIRMACAO",
    tipo: "PEDIDO",
    motivo: "O documento lista produtos, quantidades e pede a entrega.",
    ...overrides,
  } as TriageResult;
}

// The same order without CNPJ: the name gives two candidates.
export function orderByNameResult(
  overrides: ResultOverrides = {},
): TriageResult {
  return orderResult({
    identificacao: "NOME",
    cnpjNoDocumento: null,
    nomeNoDocumento: "Jaçanã",
    cliente: null,
    candidatos: [JACANA, JACANA_FILHO],
    pedido: triageOrder({ limiteDisponivelCentavos: null }),
    ...overrides,
  });
}

// The contract proposal of a CONTRATO triage, as backend #75 sends it.
export const CONTRACT_PROPOSAL = {
  numero: "CT-2026-014",
  cliente: {
    id: "20000000-0000-4000-8000-000000000002",
    codigoErp: "C9002",
    razaoSocial: "Construtora Escarpa S.A.",
  },
  inicio: "2026-01-15",
  fim: "2027-01-14",
  fimCalculadoPelaVigencia: true,
  avisoPrevioDias: 30,
  renovacaoAutomatica: true,
  prazoPagamentoDias: 30,
  prazoPagamentoNoDocumento: "30 dias",
  volumeMinimoCentavos: null,
  temAditivo: false,
  antecedenciaAvisoDias: 30,
  dataLimiteAviso: "2026-12-15",
  trechos: {
    fim: "vigência de 12 meses a partir da assinatura",
    avisoPrevio: null,
    renovacao: null,
    prazoPagamento: "30 dias",
    volumeMinimo: null,
  },
  alertas: [],
};

export function contractResult(overrides: ResultOverrides = {}): TriageResult {
  return orderResult({
    tipo: "CONTRATO",
    motivo: "O documento é um contrato de fornecimento com vigência.",
    pedido: null,
    ...overrides,
  });
}

export function otherResult(overrides: ResultOverrides = {}): TriageResult {
  return orderResult({
    tipo: "OUTRO",
    motivo: "O documento é um boleto, não um pedido.",
    pedido: null,
    ...overrides,
  });
}

export function unreadResult(overrides: ResultOverrides = {}): TriageResult {
  return {
    ...orderResult(),
    identificacao: "NAO_IDENTIFICADO",
    cnpjNoDocumento: null,
    nomeNoDocumento: null,
    cliente: null,
    candidatos: [],
    passos: [
      {
        acao: "DOCUMENT_READ_FAILED",
        detalhe: "O PDF tem mais de 3 páginas e não foi lido.",
      },
    ],
    pedido: null,
    situacao: "ERRO",
    tipo: null,
    motivo: null,
    ...overrides,
  } as TriageResult;
}

// A client page of GET /clientes for "Buscar outro cliente…".
export function clientPage() {
  const client = (base: typeof JACANA) => ({
    id: base.id,
    codigoErp: base.codigoErp,
    razaoSocial: base.razaoSocial,
    cnpj: base.cnpj,
    cidade: base.cidade,
    uf: base.uf,
    status: "ATIVO",
    codigoVendedor: base.codigoVendedor,
    vendedorNome: base.codigoVendedor,
    limiteDisponivelCentavos: 1_250_000,
  });
  return {
    itens: [client(JACANA), client(JACANA_FILHO)],
    total: 2,
    pagina: 1,
    tamanhoPagina: 60,
  };
}

// A product page of GET /produtos for the unmatched item.
export function productPage() {
  const product = (base: typeof CABLE, categoria: string) => ({
    id: base.id,
    codigoErp: base.codigoErp,
    descricao: base.descricao,
    categoria,
    unidade: base.unidade,
    precoTabelaCentavos: base.precoTabelaCentavos,
  });
  const lamp = {
    id: "70000000-0000-4000-8000-000000000004",
    codigoErp: "P4004",
    descricao: "Luminária hermética LED 36 W",
    categoria: "Iluminação",
    unidade: "UN",
    precoTabelaCentavos: 8_990,
  };
  return {
    itens: [
      product(CABLE, "Fios e cabos"),
      product(SOCKET, "Tomadas"),
      product(BREAKER, "Proteção"),
      lamp,
    ],
    total: 4,
    pagina: 1,
    tamanhoPagina: 20,
  };
}

export const LAMP_ID = "70000000-0000-4000-8000-000000000004";

export function pdfFile(name = "pedido-jacana.pdf", bytes = 1_000) {
  return new File([new Uint8Array(bytes)], name, { type: "application/pdf" });
}
