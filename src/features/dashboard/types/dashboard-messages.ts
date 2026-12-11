export const DASHBOARD_TITLE = "Painel do comercial";
export const WEEK_TAB = "Semana";
export const OVERDUE_TAB = "Clientes em atraso";
export const NEVER_SYNCED = "Títulos ainda não sincronizados.";
export const CURRENT_WEEK = "(semana atual, até hoje)";
export const PREVIOUS_WEEK = "Semana anterior";
export const NEXT_WEEK = "Próxima semana";
export const WEEK_SALES = "Vendas da semana";
export const WEEK_SALES_SUBTITLE = "Pedidos feitos na semana";
export const GAUGE_LABEL = "Vendas da semana comparadas à semana anterior";
export const NO_PREVIOUS_SALES = "Sem vendas na semana anterior para comparar.";
export const NEGATIVE_PREVIOUS_SALES =
  "Comparação indisponível: saldo de vendas negativo na semana anterior.";
export const TODAY = "Situação de hoje";
export const HIGH_RISK = "Clientes em risco alto";
export const RISK_NOT_CALCULATED = "O risco ainda não foi calculado.";
export const SEE_LIST = "Ver lista";
export const BY_SALESPERSON = "Por vendedor";
export const BY_STATE = "Por estado";
export const NO_SALES = "Nenhuma venda nesta semana.";
export const NO_ACTIVE_SALESPERSON = "Sem vendedor ativo";
export const ALL_PORTFOLIOS = "Todas as carteiras";
export const SALESPERSON = "Vendedor";
export const NO_OVERDUE = "Nenhum cliente em atraso.";
export const NO_OVERDUE_IN_PORTFOLIO =
  "Nenhum cliente em atraso nesta carteira.";
export const NOTICES = "Avisos";
export const BLOCKING_WARNING = "Ao vencer, o cliente fica bloqueado no ERP.";
export const LOADING_WEEK = "Carregando a semana...";
export const LOADING_OVERDUE = "Carregando os clientes em atraso...";
export const LOADING_NOTICES = "Carregando os avisos...";
export const LOADING_RECEIVABLES = "Carregando os títulos vencidos...";
export const WEEK_FAILED = "Não foi possível carregar a semana.";
export const OVERDUE_FAILED =
  "Não foi possível carregar os clientes em atraso.";
export const NOTICES_FAILED = "Não foi possível carregar os avisos.";
export const MARK_HANDLED = "Marcar como tratado";
export const CONFIRM = "Confirmar";
export const CANCEL = "Cancelar";
export const NOTICE_ALREADY_HANDLED = "Este aviso já foi tratado.";
export const CONTRACT_WITHOUT_NOTICE =
  "Este contrato não tem mais aviso para tratar.";
export const MARK_HANDLED_FAILED =
  "Não foi possível marcar o aviso como tratado. Tente de novo.";
export const WAITING_FOR_FINANCE =
  "Aguardando financeiro há mais de 1 dia útil";
export const OPEN_ORDER = "Abrir";
export const RECEIVABLES_FAILED =
  "Não foi possível carregar os títulos vencidos.";

export function syncedAt(dateTime: string): string {
  return `Títulos sincronizados em ${dateTime}`;
}

export function clientCount(count: number): string {
  return count === 1 ? "1 cliente" : `${String(count)} clientes`;
}

export function dayCount(days: number): string {
  return days === 1 ? "1 dia" : `${String(days)} dias`;
}

export function markHandledQuestion(numero: string): string {
  return `Marcar o aviso do contrato ${numero} como tratado?`;
}

export function noticeCount(count: number): string {
  return count === 1
    ? "1 aviso pede ação"
    : `${String(count)} avisos pedem ação`;
}
