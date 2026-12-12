import { describe, expect, it } from "vitest";

import { contractReviewValues } from "../lib/contract-proposal";
import type { TriageResult } from "../types/triage";
import {
  CONTRACT_PROPOSAL,
  ESCARPA,
  JACANA,
  TRIAGE_ID,
  chosenClient,
  contractResult,
} from "./triage-test-data";

function withProposal(proposal: object = CONTRACT_PROPOSAL): TriageResult {
  return contractResult({
    cliente: chosenClient(ESCARPA),
    contrato: proposal,
  } as never);
}

describe("contractReviewValues", () => {
  it("fills the review with the proposal, the file, and the document", () => {
    const result = withProposal();

    expect(contractReviewValues(result)).toEqual({
      numero: "CT-2026-014",
      cliente: {
        id: "20000000-0000-4000-8000-000000000002",
        codigoErp: "C9002",
        razaoSocial: "Construtora Escarpa S.A.",
      },
      inicio: "2026-01-15",
      fim: "2027-01-14",
      avisoPrevioDias: 30,
      antecedenciaAvisoDias: 30,
      renovacaoAutomatica: true,
      prazoPagamentoDias: 30,
      volumeMinimoCentavos: null,
      temAditivo: false,
      arquivo: result.arquivo,
      documentoId: TRIAGE_ID,
      trechos: {
        fim: "vigência de 12 meses a partir da assinatura",
        prazoPagamentoDias: "30 dias",
      },
    });
  });

  it("puts each excerpt under its form field", () => {
    const values = contractReviewValues(
      withProposal({
        ...CONTRACT_PROPOSAL,
        trechos: {
          fim: "até 14/01/2027",
          avisoPrevio: "aviso de 60 dias",
          renovacao: "renova-se automaticamente",
          prazoPagamento: "pagamento em 28 dias",
          volumeMinimo: "mínimo de R$ 12.500,00 por mês",
        },
      }),
    );

    expect(values?.trechos).toEqual({
      fim: "até 14/01/2027",
      avisoPrevioDias: "aviso de 60 dias",
      renovacaoAutomatica: "renova-se automaticamente",
      prazoPagamentoDias: "pagamento em 28 dias",
      volumeMinimo: "mínimo de R$ 12.500,00 por mês",
    });
  });

  it("takes the client the triage shows over the proposed one", () => {
    const result = contractResult({
      cliente: chosenClient(JACANA),
      contrato: CONTRACT_PROPOSAL,
    } as never);

    expect(contractReviewValues(result)?.cliente).toEqual({
      id: JACANA.id,
      codigoErp: JACANA.codigoErp,
      razaoSocial: JACANA.razaoSocial,
    });
  });

  it("keeps the proposed client when the triage has none", () => {
    const result = contractResult({
      cliente: null,
      contrato: CONTRACT_PROPOSAL,
    } as never);

    expect(contractReviewValues(result)?.cliente).toEqual(
      CONTRACT_PROPOSAL.cliente,
    );
  });

  it("gives nothing for a triage without a proposal", () => {
    expect(contractReviewValues(contractResult())).toBeNull();
  });
});
