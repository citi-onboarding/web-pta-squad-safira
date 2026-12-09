import type { ContractNoticeStatus } from "../types/contracts";

export const CONTRACT_STATUSES: readonly ContractNoticeStatus[] = [
  "EM_DIA",
  "AVISAR",
  "PRAZO_DE_AVISO_VENCIDO",
  "VENCIDO",
];

// The status kept in the address (`?situacao=`); `null`, every contract, for
// an unknown one.
export function parseContractStatus(
  value: string | null,
): ContractNoticeStatus | null {
  return CONTRACT_STATUSES.find((status) => status === value) ?? null;
}
