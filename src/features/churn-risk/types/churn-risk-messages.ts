// Interface text of the page "Clientes em risco" (FRONT-10, S3T05).

export const CHURN_RISK_TITLE = "Clientes em risco";
export const CHURN_RISK_CAPTION = "Clientes em risco";
export const ALL_PORTFOLIOS_TEXT =
  "Clientes com risco alto e médio de deixar de comprar, de todas as carteiras.";
export const OWN_PORTFOLIO_TEXT =
  "Clientes da sua carteira com risco alto e médio de deixar de comprar.";
export const RECALCULATED_WEEKLY = "O risco é recalculado toda semana.";

export const LOADING_RISKS = "Carregando clientes em risco…";
export const RISKS_LOAD_FAILED =
  "Não foi possível carregar os clientes em risco. Tente de novo.";
export const NOT_CALCULATED = "O risco ainda não foi calculado.";
export const NOT_CALCULATED_TEXT =
  "A lista aparece depois do primeiro cálculo semanal.";
export const NOBODY_AT_RISK =
  "Nenhum cliente com risco alto ou médio no último cálculo.";
export const NOBODY_WITH_FILTERS = "Nenhum cliente em risco com esses filtros.";

export const FILTER_BY_SELLER = "Vendedor";
export const EVERY_SELLER = "Todos os vendedores";
export const FILTER_BY_SEGMENT = "Segmento";
export const EVERY_SEGMENT = "Todos os segmentos";

export const NO_PURCHASE = "Sem compras";
export const NO_DEADLINE = "Sem prazo";
export const RECORD_CONTACT = "Marcar contato";
export const CONTACT_LABEL = "Contato";
export const LOADING_CONTACT = "Carregando o contato…";
export const CONTACT_LOAD_FAILED = "Não foi possível carregar o contato.";
export const TRY_AGAIN = "Tentar de novo";
export const CONTACT_FAILED =
  "Não foi possível registrar o contato. Tente de novo.";

export function clientCount(count: number): string {
  return count === 1 ? "1 cliente" : `${String(count)} clientes`;
}

export function calculatedAt(dateTime: string): string {
  return `Calculado em ${dateTime}`;
}

export function deadline(date: string): string {
  return `Prazo: ${date}`;
}

export function recordedContact(dateTime: string, name: string): string {
  return `Contato registrado em ${dateTime} por ${name}`;
}

export function earlierContact(dateTime: string, name: string): string {
  return `Último contato em ${dateTime} por ${name}`;
}

export function missingSeller(code: string): string {
  return `${code} (sem clientes em risco)`;
}

export function recordContactWith(company: string): string {
  return `Marcar contato com ${company}`;
}

export function confirmContact(company: string): string {
  return `Confirme que o vendedor já falou com ${company}. O portal guarda a data, a hora e o seu nome, e o registro não pode ser desfeito.`;
}

export function contactRecorded(company: string): string {
  return `Contato com ${company} registrado.`;
}

export function contactAlreadyRecorded(company: string): string {
  return `O contato com ${company} já estava registrado. A lista foi atualizada.`;
}

export function riskOutdated(company: string): string {
  return `O risco de ${company} mudou com um cálculo novo. A lista foi atualizada.`;
}

// What the page says after the manager confirms a contact.
export function contactNotice(
  kind: "recorded" | "already-recorded" | "outdated",
  company: string,
): string {
  switch (kind) {
    case "recorded":
      return contactRecorded(company);
    case "already-recorded":
      return contactAlreadyRecorded(company);
    case "outdated":
      return riskOutdated(company);
  }
}

// The block on the salesperson's initial page (E02, US-028).
export const SELLER_BLOCK_TEXT =
  "Clientes da sua carteira com risco alto de deixar de comprar.";
export const SELLER_BLOCK_LIST = "Clientes da sua carteira em risco alto";
export const SELLER_NOBODY_AT_HIGH_RISK =
  "Nenhum cliente da sua carteira em risco alto.";
export const SEE_ALL_AT_RISK = "Ver todos os clientes em risco";
export const SELLER_RISKS_LOAD_FAILED =
  "Não foi possível carregar os clientes em risco.";

export function contactUntil(date: string): string {
  return `Contato até ${date}`;
}
