import { formatDate } from "./format-date";

export function expiredContractMessage(date: string): string {
  return `Contrato do cliente vencido em ${formatDate(date)}. O pedido não pode ser enviado até a renovação do contrato. Fale com a gerente comercial.`;
}
