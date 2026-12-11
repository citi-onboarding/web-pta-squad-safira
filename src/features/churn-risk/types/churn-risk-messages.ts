import type { ChurnContactOutcome } from "./churn-risk";

// Interface text of the page "Clientes em risco" (FRONT-10, S3T05), of the
// salesperson's block (E02) and of the contact record (question 20).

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
export const LATE_ONLY = "Só com contato atrasado";

export const NO_PURCHASE = "Sem compras";
export const NO_DEADLINE = "Sem prazo";
export const RECORD_CONTACT = "Registrar contato";
export const CONTACT_LABEL = "Contato";
export const LOADING_CONTACT = "Carregando o contato…";
export const CONTACT_LOAD_FAILED = "Não foi possível carregar o contato.";
export const TRY_AGAIN = "Tentar de novo";
export const CONTACT_FAILED =
  "Não foi possível registrar o contato. Tente de novo.";

// The dialog "Registrar contato" (question 20, answered on 08/12/2026).
export const OUTCOME_LABEL = "Resultado";
export const CHOOSE_OUTCOME = "Escolha o resultado";
export const OUTCOME_REQUIRED = "Escolha o resultado.";
export const NEXT_ACTION_LABEL = "Próxima ação";
export const NEXT_ACTION_REQUIRED = "Escreva a próxima ação.";
export const NEXT_ACTION_HINT = "Até 500 caracteres.";

export const OUTCOME_LABELS: Record<ChurnContactOutcome, string> = {
  VAI_VOLTAR_A_COMPRAR: "Vai voltar a comprar",
  SEM_INTERESSE: "Sem interesse",
  PROBLEMA_COM_A_DISTRILUX: "Problema com a DistriLux",
  SEM_RESPOSTA: "Não atendeu",
  CLIENTE_PERDIDO: "Cliente perdido",
};

// The refusals of the API, by `codigo` (a 404 reads like an outdated risk).
export const CONTACT_ALREADY_RECORDED =
  "O contato deste cliente já foi registrado.";
export const RISK_RECALCULATED = "O risco foi recalculado. Atualize a lista.";

// The weekly calculation did not run (S3T05 card).
export function staleCalculation(date: string): string {
  return `O cálculo desta semana não rodou. Mostrando o de ${date}.`;
}

export function clientCount(count: number): string {
  return count === 1 ? "1 cliente" : `${String(count)} clientes`;
}

export function calculatedAt(dateTime: string): string {
  return `Calculado em ${dateTime}`;
}

export function contactUntil(date: string): string {
  return `Contato até ${date}`;
}

// A sentence ends with one period, even when the person typed it.
function sentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}

// The contact of the current calculation. Contacts recorded before
// question 20 was answered have neither result nor next action.
export function recordedContact(
  date: string,
  name: string,
  outcome: ChurnContactOutcome | null,
  nextAction: string | null,
): string {
  const base = `Contato em ${date} por ${name}`;
  if (outcome === null) {
    return base;
  }
  const withOutcome = `${base}: ${OUTCOME_LABELS[outcome]}.`;
  return nextAction === null
    ? withOutcome
    : `${withOutcome} Próxima ação: ${sentence(nextAction)}`;
}

// The same contact, as the salesperson's block shows it.
export function sellerRecordedContact(
  date: string,
  outcome: ChurnContactOutcome | null,
): string {
  return outcome === null
    ? `Contato em ${date}`
    : `Contato em ${date}: ${OUTCOME_LABELS[outcome]}`;
}

export function earlierContact(date: string, name: string): string {
  return `Último contato em ${date} por ${name}`;
}

export function missingSeller(code: string): string {
  return `${code} (sem clientes em risco)`;
}

export function recordContactWith(company: string): string {
  return `Registrar contato com ${company}`;
}

export function contactDialogText(company: string): string {
  return `Registre a tentativa de contato com ${company}. O portal guarda a data e o seu nome, e o registro não pode ser desfeito.`;
}

export function contactRecorded(company: string): string {
  return `Contato com ${company} registrado.`;
}

// What the page says after a contact is sent.
export function contactNotice(
  kind: "recorded" | "already-recorded" | "outdated",
  company: string,
): string {
  switch (kind) {
    case "recorded":
      return contactRecorded(company);
    case "already-recorded":
      return CONTACT_ALREADY_RECORDED;
    case "outdated":
      return RISK_RECALCULATED;
  }
}

// The block on the salesperson's initial page (E02, US-028).
export const SELLER_BLOCK_TEXT =
  "Clientes da sua carteira com risco alto de deixar de comprar.";
export const SELLER_BLOCK_LIST = "Clientes da sua carteira em risco alto";
// The block shows five clients; the button shows the others (PM, 11/12).
export const seeMoreCases = (count: number) =>
  count === 1 ? "Ver mais 1 caso" : `Ver mais ${String(count)} casos`;
export const SEE_FEWER_CASES = "Ver menos";
export const SEE_ALL_AT_RISK = "Ver todos os clientes em risco";
export const SELLER_RISKS_LOAD_FAILED =
  "Não foi possível carregar os clientes em risco.";
