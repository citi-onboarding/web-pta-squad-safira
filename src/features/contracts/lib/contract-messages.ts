import type { ContractSaveProblem } from "./contract-save-problem";

export const CONTRACT_SAVE_MESSAGES: Record<ContractSaveProblem, string> = {
  CONTRATO_JA_CADASTRADO: "Já existe um contrato com este número.",
  CLIENTE_NAO_ENCONTRADO:
    "O cliente escolhido não foi encontrado. Escolha o cliente de novo.",
  DOCUMENTO_NAO_ENCONTRADO:
    "O PDF deste contrato não foi encontrado. Envie o contrato de novo pela triagem.",
  DOCUMENTO_JA_CONFIRMADO: "Este documento já foi cadastrado como contrato.",
  DOCUMENTO_INVALIDO:
    "Este documento não pode mais virar contrato. Abra a triagem de novo.",
  FIM_INVALIDO:
    "Confira o fim da vigência: ele não pode ser antes do início, nem deixar a data limite antes do ano 1.",
};

export const CONTRACT_SAVE_FAILED =
  "Não foi possível salvar o contrato. Tente de novo.";

export function leadTimeHint(days: number): string {
  return `O portal avisa a gerente ${String(days)} dias antes da data limite.`;
}

export function excerptText(excerpt: string): string {
  return `Do contrato: ${excerpt}`;
}

export function clientLabel(client: {
  razaoSocial: string;
  codigoErp: string;
}): string {
  return `${client.razaoSocial} · ${client.codigoErp}`;
}
