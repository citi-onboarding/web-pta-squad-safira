import { z } from "zod";

// Copied from openapi.json of backend-pta-squad-safira, develop, merge 9209252
// (IA-02: #58 and #61; IA-03 order draft contract: #66). Strict like the
// contract (additionalProperties false): a renamed or extra field fails the
// read instead of showing an empty section. Keep in sync with it.

const clientStatusSchema = z.enum(["ATIVO", "BLOQUEADO", "INATIVO"]);

export const triageCandidateSchema = z.strictObject({
  id: z.uuid(),
  codigoErp: z.string(),
  razaoSocial: z.string(),
  cnpj: z.string(),
  cidade: z.string(),
  uf: z.string().length(2),
  codigoVendedor: z.string(),
});

export const triageClientSchema = z.strictObject({
  ...triageCandidateSchema.shape,
  status: clientStatusSchema,
  // Whether the viewer is a manager or owns the client's portfolio.
  naCarteira: z.boolean(),
});

const observationSchema = z.strictObject({
  categoria: z.enum([
    "SEM_CNPJ",
    "ITENS_SEM_CODIGO",
    "ITEM_CONSOLIDADO",
    "PRODUTO_FORA_DO_CATALOGO",
    "UNIDADE_DIVERGENTE",
    "PEDIDO_DE_DESCONTO",
    "CONDICAO_DE_PAGAMENTO_SOLICITADA",
    "DOCUMENTO_ESCANEADO",
    "DOCUMENTO_MANUSCRITO",
    "INSTRUCAO_NO_DOCUMENTO",
  ]),
  detalhe: z.string(),
});

const clientAlertSchema = z.strictObject({
  categoria: z.enum([
    "CLIENTE_BLOQUEADO",
    "CLIENTE_INATIVO",
    "CONTRATO_VENCIDO",
    "NOME_PARECIDO",
    "NOME_DIFERENTE_DO_CADASTRO",
  ]),
  detalhe: z.string(),
});

const stepSchema = z.strictObject({
  acao: z.string(),
  detalhe: z.string(),
});

export const triageProductSchema = z.strictObject({
  id: z.uuid(),
  codigoErp: z.string(),
  descricao: z.string(),
  unidade: z.string(),
  ativo: z.boolean(),
  precoTabelaCentavos: z.int().min(0),
});

export const triageOrderItemSchema = z.strictObject({
  posicao: z.int().min(0),
  trechos: z.array(z.string()).min(1),
  // Each document line of the item (backend #80). Optional, so the page
  // reads a server that does not send it yet.
  linhas: z
    .array(
      z.strictObject({
        trecho: z.string(),
        quantidade: z.number().nonnegative(),
        unidadeNoDocumento: z.string().nullable(),
        precoNoDocumentoCentavos: z.int().min(0).nullable(),
      }),
    )
    .optional(),
  produto: triageProductSchema.nullable(),
  quantidade: z.int().min(1).max(9999).nullable(),
  unidadeNoDocumento: z.string().nullable(),
  precoNoDocumentoCentavos: z.int().min(0).nullable(),
  situacao: z.enum([
    "CONFERIDO",
    "REVISAR_UNIDADE",
    "SEM_CORRESPONDENCIA",
    "CONFIRMAR_SOMA",
  ]),
  // Cliente pediu {n} m: {r} rolos de {m} m (arredondado para cima).
  conversaoRolos: z
    .strictObject({
      metrosPedidos: z.number().positive(),
      metrosPorRolo: z.int().positive(),
      rolos: z.int().positive(),
    })
    .nullable(),
});

export const triageOrderSchema = z.strictObject({
  itens: z.array(triageOrderItemSchema),
  alertas: z.array(
    z.strictObject({
      categoria: z.enum([
        "TOTAL_ACIMA_DO_LIMITE",
        "TITULOS_VENCIDOS",
        "PRODUTO_INATIVO",
        "PRECO_DIFERENTE_DO_ERP",
      ]),
      posicao: z.int().min(0).nullable(),
      detalhe: z.string(),
    }),
  ),
  totalErpCentavos: z.int().min(0),
  limiteDisponivelCentavos: z.int().nullable(),
  temItemNoCatalogo: z.boolean(),
});

// The contract proposal of a CONTRATO triage (IA-04): TriageContract of the
// backend change add-contract-proposal (branch feat/contractProposal). Dates
// and the deadline are computed by the server (RN-11, RN-19).
const excerpt = z.string().max(300).nullable();

export const triageContractSchema = z.strictObject({
  numero: z.string(),
  cliente: z
    .strictObject({
      id: z.uuid(),
      codigoErp: z.string(),
      razaoSocial: z.string(),
    })
    .nullable(),
  inicio: z.iso.date(),
  fim: z.iso.date(),
  fimCalculadoPelaVigencia: z.boolean(),
  avisoPrevioDias: z.int().min(0),
  renovacaoAutomatica: z.boolean(),
  prazoPagamentoDias: z.int().min(0).nullable(),
  prazoPagamentoNoDocumento: z.string().nullable(),
  volumeMinimoCentavos: z.int().min(0).nullable(),
  temAditivo: z.boolean(),
  antecedenciaAvisoDias: z.literal(30),
  dataLimiteAviso: z.iso.date(),
  trechos: z.strictObject({
    fim: excerpt,
    avisoPrevio: excerpt,
    renovacao: excerpt,
    prazoPagamento: excerpt,
    volumeMinimo: excerpt,
  }),
  alertas: z.array(
    z.strictObject({
      categoria: z.enum([
        "CONTRATO_JA_CADASTRADO",
        "CONTRATO_LIDO_JA_TERMINOU",
        "PRAZO_DE_PAGAMENTO_A_CONFERIR",
      ]),
      detalhe: z.string(),
    }),
  ),
});

const documentType = z.enum(["PEDIDO", "CONTRATO", "OUTRO"]);
const reason = z.string().min(1).max(300);

const commonShape = {
  id: z.uuid(),
  arquivo: z.string(),
  enviadoEm: z.iso.datetime({ offset: true }),
  identificacao: z.enum(["CNPJ", "NOME", "INDICADO", "NAO_IDENTIFICADO"]),
  cnpjNoDocumento: z.string().nullable(),
  nomeNoDocumento: z.string().nullable(),
  cliente: triageClientSchema.nullable(),
  candidatos: z.array(triageCandidateSchema).max(5),
  observacoes: z.array(observationSchema),
  alertas: z.array(clientAlertSchema),
  passos: z.array(stepSchema),
  pedido: triageOrderSchema.nullable(),
  contrato: triageContractSchema.nullable(),
};

// The three shapes of TriageResult, by `situacao`.
export const triageResultSchema = z.union([
  z.strictObject({
    ...commonShape,
    situacao: z.enum(["AGUARDANDO_CONFIRMACAO", "CONFIRMADO"]),
    tipo: documentType,
    motivo: reason,
  }),
  z.strictObject({
    ...commonShape,
    situacao: z.literal("DESCARTADO"),
    tipo: documentType.nullable(),
    motivo: reason.nullable(),
  }),
  z.strictObject({
    ...commonShape,
    situacao: z.literal("ERRO"),
    tipo: z.null(),
    motivo: z.null(),
  }),
]);

// The body of a refusal: the screen reads `codigo` only, never `detail`.
export const triageProblemSchema = z.object({ codigo: z.string() });

// Only the order id is read from the order routes: the triage opens the order
// screen, which reads the order itself.
export const openedOrderSchema = z.object({ id: z.uuid() });

export type TriageCandidate = z.infer<typeof triageCandidateSchema>;
export type TriageClient = z.infer<typeof triageClientSchema>;
export type TriageProduct = z.infer<typeof triageProductSchema>;
export type TriageOrderItem = z.infer<typeof triageOrderItemSchema>;
export type TriageOrder = z.infer<typeof triageOrderSchema>;
export type TriageContract = z.infer<typeof triageContractSchema>;
export type TriageResult = z.infer<typeof triageResultSchema>;
export type TriageObservation = TriageResult["observacoes"][number];
export type TriageClientAlert = TriageResult["alertas"][number];
export type OrderLine = { produtoId: string; quantidade: number };
