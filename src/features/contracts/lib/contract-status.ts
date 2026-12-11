import type {
  ContractListItem,
  ContractNoticeStatus,
} from "@/shared/lib/contract-list";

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

// The contracts of the chosen status, in the server's order; every contract
// when none is chosen.
export function contractsWithStatus(
  contracts: readonly ContractListItem[],
  situacao: ContractNoticeStatus | null,
): readonly ContractListItem[] {
  return situacao === null
    ? contracts
    : contracts.filter((contract) => contract.situacao === situacao);
}
