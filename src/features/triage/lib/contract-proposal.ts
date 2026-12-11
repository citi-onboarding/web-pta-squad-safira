import type { TriageContract, TriageResult } from "../types/triage";

// The form fields the contract review shows an excerpt under, with the
// proposal's excerpt for each.
const EXCERPT_FIELDS = {
  fim: "fim",
  avisoPrevioDias: "avisoPrevio",
  renovacaoAutomatica: "renovacao",
  prazoPagamentoDias: "prazoPagamento",
  volumeMinimoCentavos: "volumeMinimo",
} as const satisfies Record<string, keyof TriageContract["trechos"]>;

type ExcerptField = keyof typeof EXCERPT_FIELDS;

// The values that open the contract review (IA-04), in the API's shapes: the
// proposal, the triage's file, and its document. The contracts feature reads
// them in src/app, so neither feature imports the other.
export type ContractProposalValues = Omit<
  TriageContract,
  | "fimCalculadoPelaVigencia"
  | "prazoPagamentoNoDocumento"
  | "dataLimiteAviso"
  | "trechos"
  | "alertas"
> & {
  arquivo: string;
  documentoId: string;
  trechos: Partial<Record<ExcerptField, string>>;
};

// `null` when the triage carries no proposal.
export function contractReviewValues(
  result: TriageResult,
): ContractProposalValues | null {
  const proposal = result.contrato;
  if (proposal === null) {
    return null;
  }
  const trechos: Partial<Record<ExcerptField, string>> = {};
  for (const [field, source] of Object.entries(EXCERPT_FIELDS) as [
    ExcerptField,
    keyof TriageContract["trechos"],
  ][]) {
    const text = proposal.trechos[source];
    if (text !== null) {
      trechos[field] = text;
    }
  }
  return {
    numero: proposal.numero,
    cliente: proposal.cliente,
    inicio: proposal.inicio,
    fim: proposal.fim,
    avisoPrevioDias: proposal.avisoPrevioDias,
    antecedenciaAvisoDias: proposal.antecedenciaAvisoDias,
    renovacaoAutomatica: proposal.renovacaoAutomatica,
    prazoPagamentoDias: proposal.prazoPagamentoDias,
    volumeMinimoCentavos: proposal.volumeMinimoCentavos,
    temAditivo: proposal.temAditivo,
    arquivo: result.arquivo,
    documentoId: result.id,
    trechos,
  };
}
