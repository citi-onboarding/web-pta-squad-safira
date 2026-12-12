// Interface texts of the triage. The task, the prototype, and the proposals
// sent to the PM (design, "Questions to the PM").

import { formatDate } from "@/shared/lib/format-date";

export const PAGE_TEXT =
  "Envie qualquer documento que um cliente mandou. O agente diz se é pedido, contrato ou outro documento, e de qual cliente, consulta o portal e propõe o que fazer. Nada é gravado nem enviado sem a sua confirmação.";
export const UPLOAD_LIMITS =
  "PDF com texto ou só imagem (digitalizado). Até 5 MB e 3 páginas.";
export const NOT_PDF = "Envie um arquivo PDF.";
export const TOO_LARGE = "O arquivo passou de 5 MB. Envie um PDF de até 5 MB.";
export const READING =
  "O agente está lendo o documento e consultando o portal…";
export const AGENT_UNAVAILABLE =
  "O agente está indisponível agora. Tente de novo em alguns minutos.";
export const UPLOAD_CLIENT_NOT_FOUND =
  "O cliente indicado não foi encontrado. Envie o documento sem escolher o cliente.";
export const UPLOAD_FAILED =
  "Não foi possível enviar o documento. Tente de novo.";

export const RESULT_LOADING = "Carregando a triagem…";
export const RESULT_FAILED =
  "Não foi possível carregar a triagem. Tente de novo.";
export const RESULT_NOT_FOUND = "Triagem não encontrada.";

export const TYPE_NAMES = {
  PEDIDO: "Pedido de compra",
  CONTRATO: "Contrato de fornecimento",
  OUTRO: "Outro documento",
} as const;

// Names the read-only tools each request offers the agent (IA-02, IA-03,
// IA-04): keep it in step with the backend's allowed-tools.ts.
export const AGENT_NOTE =
  "O agente lê o documento e só consulta dados: o cadastro de clientes, pelo CNPJ ou pelo nome; num pedido, o catálogo de produtos, a situação, o crédito e os títulos vencidos do cliente; num contrato, se o número já está cadastrado. Ele não grava, não envia e não aprova nada, e o portal confere tudo de novo. Cada triagem fica registrada com estes passos.";

export const FILE_NOT_KEPT = "O arquivo não foi guardado.";
export const FILE_FAILED = "Não foi possível mostrar o documento.";

export const UNREAD_TITLE = "Não foi possível ler este arquivo.";
export const UNREAD_TEXT =
  "O documento ficou registrado como não lido. Confira se é o arquivo certo ou peça outro ao cliente.";

export const INSTRUCTION_WARNING =
  "O documento tem texto pedindo ações ao sistema. O portal não segue instruções de documentos: nada foi aprovado e nenhum desconto foi aplicado. O texto aparece abaixo só para você ler.";
export const READ_ONLY_CONDITION =
  "Só para leitura. Descontos e condições não são aplicados pelo portal: vale o preço de tabela do ERP.";

export const CHOOSE_NOT_FOUND =
  "O cliente escolhido não foi encontrado. Escolha outro cliente.";
export const CHOOSE_FAILED =
  "Não foi possível escolher o cliente. Tente de novo.";

export const ITEM_STATUS_NAMES = {
  CONFERIDO: "Conferido",
  REVISAR_UNIDADE: "Revisar",
  CONFIRMAR_SOMA: "Confirmar soma",
  SEM_CORRESPONDENCIA: "Sem correspondência",
} as const;
export const NO_MATCH =
  "Nenhum produto ativo do catálogo corresponde. Escolha um produto ou remova o item.";
export const INVALID_QUANTITY = "Informe uma quantidade de 1 a 9999.";
export const ITEM_REMOVED = "Item removido.";
export const NO_CATALOG_ITEM =
  "Nenhum item do documento corresponde a um produto do catálogo. Monte o pedido manualmente.";
export const ITEMS_NOT_READ =
  "O agente não leu os itens deste documento. Monte o pedido manualmente.";

export const NEED_CLIENT = "Escolha o cliente para continuar.";
export const CLIENT_BLOCKED =
  "Cliente bloqueado: não é possível montar pedido.";
export const CLIENT_INACTIVE = "Cliente inativo: não é possível montar pedido.";
export const REVIEW_ITEMS = "Revise os itens marcados para continuar.";
export const inactiveProduct = (codigoErp: string) =>
  `O produto ${codigoErp} está inativo no ERP. Escolha outro produto ou tire o item.`;
export const totalAboveLimit = (total: string, limit: string) =>
  `O total de ${total} supera o limite disponível de ${limit}.`;
export const NO_ITEMS_LEFT =
  "Todos os itens foram removidos. Monte o pedido manualmente.";
export const CONFIRM_NOTE =
  "Ao confirmar, os itens viram um pedido em montagem e seguem as regras de crédito e envio (US-005 a US-007). O agente nunca envia nada ao ERP.";
export const TOO_MANY_LINES =
  "O pedido passa de 50 itens. Remova itens para continuar.";
export const ALREADY_ORDER = "Este documento já virou um pedido.";
export const ALREADY_CONTRACT = "Este documento já virou um contrato.";
export const DOCUMENT_REFUSED =
  "Não foi possível montar o pedido a partir deste documento.";
export const CONFIRM_FAILED =
  "Não foi possível montar o pedido. Tente de novo.";
export const ITEMS_COPIED = "Itens conferidos. Revise o pedido e envie.";
export const ITEMS_NOT_COPIED =
  "Não foi possível copiar os itens. Inclua-os no pedido.";

export const CONTRACT_PROPOSAL = "Proposta do agente: cadastrar o contrato";
export const CONTRACT_BY_MANAGER =
  "Quem cadastra contratos é a gerente comercial.";
export const CHECK_CONTRACT = "Conferir o cadastro";
export const CONTRACT_ADDENDUM =
  "Este contrato tem termo aditivo. Valem a vigência e as condições do aditivo mais recente.";
export const CONTRACT_COMPUTED_END =
  "O fim da vigência foi calculado pela duração em meses. Confira no contrato.";
export const OTHER_DOCUMENT = "Este documento não é pedido nem contrato.";

export const DISCARDED = "Este documento foi descartado.";
export const DISCARD_FAILED =
  "Não foi possível descartar a triagem. Tente de novo.";

// The proposal line of the prototype: client, term, notice period and renewal,
// with the dates as dd/mm/aaaa (US-020, criterion 3).
export function contractSummary(proposal: {
  cliente: { razaoSocial: string } | null;
  inicio: string;
  fim: string;
  avisoPrevioDias: number;
  renovacaoAutomatica: boolean;
}) {
  const parts = [
    proposal.cliente?.razaoSocial ?? "Cliente não identificado",
    `vigência de ${formatDate(proposal.inicio)} a ${formatDate(proposal.fim)}`,
    `aviso prévio de ${String(proposal.avisoPrevioDias)} ${proposal.avisoPrevioDias === 1 ? "dia" : "dias"}`,
  ];
  if (proposal.renovacaoAutomatica) {
    parts.push("renovação automática");
  }
  return parts.join(" · ");
}

export function otherPortfolio(vendedor: string) {
  return `Este cliente é da carteira de ${vendedor}. Só o vendedor da carteira ou a gerente monta o pedido.`;
}

export function quantityAboveLimit(codigo: string) {
  return `A quantidade de ${codigo} passa de 9999. Ajuste os itens desse produto.`;
}

export function rollConversion(conversion: {
  metrosPedidos: number;
  metrosPorRolo: number;
  rolos: number;
}) {
  const meters = new Intl.NumberFormat("pt-BR").format(
    conversion.metrosPedidos,
  );
  return `Cliente pediu ${meters} m: ${String(conversion.rolos)} ${conversion.rolos === 1 ? "rolo" : "rolos"} de ${String(conversion.metrosPorRolo)} m (arredondado para cima). Avise o cliente.`;
}

export function quantityNeedsReview(unit: string) {
  return `Quantidade precisa de revisão: o pedido aceita de 1 a 9.999 ${unit}, sem fração. Informe a quantidade em ${unit}.`;
}

export function partialTotal(count: number) {
  return `parcial: ${String(count)} ${count === 1 ? "item" : "itens"} sem preço comparável no PDF`;
}
