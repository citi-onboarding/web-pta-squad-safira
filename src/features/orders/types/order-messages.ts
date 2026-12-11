// Interface texts of the new order screen: the prototype's "Novo pedido",
// the BACK-06 task (refused clients), and the developer's answers of
// 2026-12-01 (send-button reasons and save errors).

export const OPENING_ORDER = "Abrindo o pedido…";
export const LOADING_ORDER = "Carregando pedido…";
export const CLIENT_NOT_FOUND = "Cliente não encontrado.";
export const CLIENT_BLOCKED =
  "Cliente bloqueado: não pode receber pedido novo.";
export const CLIENT_INACTIVE = "Cliente inativo: não pode receber pedido novo.";
export const OPEN_FAILED = "Não foi possível abrir o pedido. Tente de novo.";
export const ORDER_NOT_FOUND = "Pedido não encontrado.";
export const LOAD_FAILED = "Não foi possível carregar o pedido. Tente de novo.";
export const ORDER_NOT_EDITABLE = "Este pedido não pode mais ser alterado.";

export const SEARCH_PRODUCTS = "Buscar produto por código ou descrição";
export const SEARCH_FAILED =
  "Não foi possível buscar os produtos. Tente de novo.";
export const NO_ACTIVE_PRODUCT =
  "Nenhum produto ativo encontrado. Produtos inativos no ERP não aparecem.";
export const INVALID_ADD_QUANTITY =
  "Quantidade precisa ser um número inteiro maior que zero.";
export const TOO_MANY_LINES = "Um pedido tem no máximo 50 itens (RN-06).";
// Not in the prototype: the search is an autocomplete and does not page
// (PM decision on the review of PR #20).
export function refineSearchMessage(shown: number, total: number): string {
  return `Mostrando ${String(shown)} de ${String(total)} produtos. Refine a busca para ver mais.`;
}
export const NO_ITEMS = "Nenhum item ainda. Busque um produto acima.";
export const INVALID_LINE_QUANTITY = "Use número inteiro maior que zero";
// Not in the prototype: the API's 9999 cap per item (review of 2026-12-02).
export const LINE_QUANTITY_TOO_LARGE = "A quantidade máxima por item é 9999.";

export const OVER_LIMIT = "Acima do limite disponível: o envio será barrado.";
export const RECALCULATED = "Total e limite recalculados a cada mudança";
export const SEND_NEEDS_ITEMS = "Adicione pelo menos um item para enviar.";
export const SEND_NEEDS_VALID_QUANTITIES =
  "Corrija as quantidades marcadas para enviar.";

// Review of PR #20: sending waits for the draft on screen to be saved, and
// leaving with a marked quantity would drop the unsaved changes.
export const SEND_WAITS_FOR_SAVE = "Aguarde o rascunho ser salvo para enviar.";
export const SEND_NEEDS_SAVE =
  "O rascunho não foi salvo. Resolva o erro para enviar.";
export const EXIT_NEEDS_VALID_QUANTITIES =
  "Corrija as quantidades marcadas antes de sair.";

export const SAVE_FAILED = "Não foi possível salvar o rascunho. Tente de novo.";
export const AMOUNT_TOO_LARGE =
  "O total passou do valor máximo de um pedido. Reduza as quantidades.";

export function summedMessage(code: string, quantity: number): string {
  return `${code} já estava no pedido: quantidade somada (${String(quantity)}).`;
}

export function inactiveProductMessage(code: string): string {
  return `${code} está inativo no ERP. Remova o item para salvar.`;
}

export function unknownProductMessage(code: string): string {
  return `${code} não existe mais no catálogo. Remova o item para salvar.`;
}

export function savedAtMessage(numero: number, time: string): string {
  return `Rascunho #${String(numero)} salvo automaticamente às ${time}`;
}

// FRONT-05: sending the order to the ERP (BACK-08).
export const SEND_TO_ERP = "Enviar ao ERP";
export const SENDING = "Enviando ao ERP…";
export const DO_NOT_CLOSE =
  "Não feche nem recarregue: o envio continua e não cria pedido em dobro.";
export const SENDING_TOO_LONG = "O envio está demorando.";
export const RETRY = "Tentar de novo";
export const SEND_FAILED = "Não foi possível enviar o pedido. Tente de novo.";
export const SEND_UNCONFIRMED =
  "Não foi possível confirmar o envio agora. “Tentar de novo” confere no ERP antes de enviar e não duplica.";
export const SENDING_SHORT = "Enviando…";
export const SEND_SHORT = "Enviar";
export const ORDER_PAGE_TITLE = "Pedido";
export const AVAILABLE_LIMIT = "Limite disponível";
export const ORDER_TOTAL = "Total do pedido";
export const EXCESS = "Passou";
export const PRICES_TABLE_CAPTION = "Preços que mudaram";
export const PRODUCT = "Produto";
export const PRICE_BEFORE = "Antes";
export const PRICE_NOW = "Agora";
export const PREVIOUS_TOTAL = "Total anterior";
export const NEW_TOTAL = "Novo total";

export function orderPageTitle(numero: number): string {
  return `Pedido #${String(numero)}`;
}
export const CREDIT_BARRED = "Pedido barrado: crédito insuficiente.";
export const CLIENT_NOT_IN_ERP =
  "Cliente não encontrado no ERP: não pode receber pedido novo.";
export const PRICES_NOT_CHECKED =
  "Não foi possível conferir os preços no ERP agora. Tente de novo em instantes.";
export const ORDER_WITHOUT_ITEMS =
  "O pedido está sem itens. Adicione pelo menos um item para enviar.";

export function unavailableProductsMessage(
  count: number,
  canSubmit: boolean,
): string {
  const singleProduct = count === 1;
  const summary = singleProduct
    ? "Produto indisponível no ERP."
    : "Produtos indisponíveis no ERP.";
  if (!canSubmit) return summary;

  const removeAction = singleProduct ? "Remova o item" : "Remova os itens";
  return `${summary} ${removeAction} para enviar o pedido.`;
}

export function unavailableProductLabel(
  descricao: string,
  produto: string,
): string {
  return `${descricao} (${produto})`;
}

export const REMOVE = "Remover";

export function removeProductLabel(descricao: string): string {
  return `Remover ${descricao}`;
}

// The statuses of ENVIO_NAO_PERMITIDO, named as their chips name them.
const NOT_ALLOWED_STATUS = {
  AGUARDANDO_FINANCEIRO: "Aguardando financeiro",
  APROVADO: "Aprovado",
  RECUSADO: "Recusado",
} as const;

export function submissionNotAllowedMessage(
  status: keyof typeof NOT_ALLOWED_STATUS,
): string {
  return `Este pedido não pode ser enviado por aqui: está “${NOT_ALLOWED_STATUS[status]}”.`;
}
export const CREDIT_NOT_CHECKED =
  "Não foi possível conferir o crédito agora. Tente de novo em instantes.";
export const SEND_ERROR_SUMMARY =
  "Erro de envio. O ERP não confirmou o pedido.";
export const SEND_ERROR = `${SEND_ERROR_SUMMARY} Use “Tentar de novo” em instantes.`;
export const RETRY_DOES_NOT_DUPLICATE =
  "Tentar de novo confere no ERP antes de enviar e usa a mesma chave: não duplica.";
export const SEND_LOCKED_AFTER_ERROR =
  "Use “Tentar de novo” para reenviar o pedido.";
// S3T15: why an expired contract disables sending, and its short form for the
// phone bar.
export const SEND_NEEDS_CONTRACT_RENEWAL =
  "O pedido não pode ser enviado até a renovação do contrato.";
export const SEND_NEEDS_CONTRACT_RENEWAL_SHORT =
  "Contrato vencido: envio bloqueado.";
export const PRICES_CHANGED_TITLE = "Preços mudaram no ERP";
export const BACK_TO_ORDER = "Voltar ao pedido";
export const CONFIRM_PRICES = "Confirmar novos preços e enviar";
export const UNBILLED_ORDERS = "Pedidos enviados não faturados";
export const VIEW_ORDER = "Ver pedido";
export const KEEP_BUILDING = "Continuar montando";

export function erpRefusedMessage(motivo: string): string {
  return `O ERP recusou o pedido. Motivo: ${motivo}. Ajuste o item e envie de novo.`;
}

// The ERP refusal when the order stays in ERRO_DE_ENVIO with its items
// locked (BACK-08, inconclusive reconciliation): only the retry moves it on,
// so it says what happened without asking for an edit.
export function erpRefusedLockedMessage(motivo: string): string {
  return `O ERP recusou o pedido. Motivo: ${motivo}.`;
}

export const CONFIRMED_TOTAL_OUT_OF_DATE =
  "O total do pedido mudou desde a sua confirmação. Confira o novo total antes de enviar.";

// No item means no price changed, only the confirmed total is out of date.
export function pricesChangedMessage(count: number): string {
  if (count === 0) {
    return CONFIRMED_TOTAL_OUT_OF_DATE;
  }
  const items = count === 1 ? "1 item" : `${String(count)} itens`;
  return `Desde que o pedido foi montado, o preço de tabela de ${items} mudou. Confira antes de enviar.`;
}

export function sentNotice(numeroErp: string | null): string {
  return `Pedido enviado ao ERP: nº ${numeroErp ?? "—"}`;
}

// The order list (FRONT-06). The text differs from the prototype ("que você
// criou"): the salesperson also sees the orders the sales manager created for
// her portfolio (RN-08). "Nenhum pedido ainda.", "Carregando pedidos…" and
// the load failure are not in the card (decided by the developer on
// 2026-12-04).
export const ALL_ORDERS_TITLE = "Pedidos";
export const ALL_ORDERS_TEXT = "Pedidos de todos os vendedores.";
export const MY_ORDERS_TITLE = "Meus pedidos";
export const MY_ORDERS_TEXT =
  "Os pedidos dos seus clientes, do mais recente para o mais antigo.";
export const ORDERS_CAPTION = "Pedidos";
export const FILTER_BY_CLIENT = "Filtrar por cliente";
export const FILTER_BY_STATUS = "Filtrar por status";
export const EVERY_STATUS = "Todos os status";
export const EVERY_SELLER = "Todos os vendedores";
export const FILTER_BY_SELLER = "Filtrar por vendedor";
export const LOADING_SELLERS = "Carregando vendedores…";
export const SELLERS_LOAD_FAILED = "Não foi possível carregar os vendedores.";
export const RELOAD_SELLERS = "Recarregar vendedores";
export const SELLER_NOT_IN_OPTIONS = "não consta nas opções";
export const LOADING_ORDERS = "Carregando pedidos…";
export const ORDERS_LOAD_FAILED =
  "Não foi possível carregar os pedidos. Tente de novo.";
export const NO_ORDER_WITH_FILTERS = "Nenhum pedido com esses filtros.";
export const NO_ORDER_YET = "Nenhum pedido ainda.";
export const NO_ERP_NUMBER = "—";

// The order page (FRONT-06): the card's "Nº no ERP: <numero>" with a colon,
// the line under the title, the banners by status, the items, and the history.
// "Nenhum item no pedido." is not in the card (decided by the developer on
// 2026-12-04).
export function erpNumberLine(numeroErp: string): string {
  return `Nº no ERP: ${numeroErp}`;
}
export const BUILT_IN_PORTAL = "Montado no portal";
export const DRAFT_SAVED = "Rascunho salvo.";
export const ITEMS = "Itens";
export const NO_ORDER_ITEMS = "Nenhum item no pedido.";
export const TOTAL = "Total";
export const STATUS_HISTORY = "Histórico de status";
export const FROM_STATUS = "de";
