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
