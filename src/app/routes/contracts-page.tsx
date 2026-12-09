import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import {
  CONTRACTS_PER_PAGE,
  ContractList,
} from "@/features/contracts/components/contract-list";
import { parseContractStatus } from "@/features/contracts/lib/contract-status";
import { contractsQueryOptions } from "@/features/contracts/queries/contracts-query";
import type { ContractNoticeStatus } from "@/features/contracts/types/contracts";
import { ButtonLink } from "@/shared/components/ui/button";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { parsePage } from "@/shared/lib/paginate";

const LEGEND =
  "Situações: Em dia (a data limite ainda está longe) · Avisar até [data] (faltam 30 dias ou menos, ou a antecedência definida no contrato) · Prazo de aviso vencido (data limite passou, vigência não terminou) · Vencido (vigência terminou).";

function contractsParams(situacao: ContractNoticeStatus | null, page = 1) {
  const params = new URLSearchParams();
  if (situacao !== null) {
    params.set("situacao", situacao);
  }
  if (page > 1) {
    params.set("pagina", String(page));
  }
  return params;
}

function contractsAddress(situacao: ContractNoticeStatus | null, page: number) {
  const query = contractsParams(situacao, page).toString();
  return query === "" ? "/contratos" : `/contratos?${query}`;
}

// /contratos?situacao=AVISAR&pagina=2: every supply contract with the status
// of its notice deadline (GERENTE only). The status and the page live in the
// address; the portal filters and pages the one list it reads (design D2).
export function ContractsPage() {
  const client = useAuthApiClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const situacao = parseContractStatus(searchParams.get("situacao"));
  const pagina = parsePage(searchParams.get("pagina"));
  const contracts = useQuery(contractsQueryOptions(client));

  // A page past the last shows the last one and moves the address to it.
  const shownCount =
    contracts.data?.contratos.filter(
      (contract) => situacao === null || contract.situacao === situacao,
    ).length ?? 0;
  const lastPage = Math.max(1, Math.ceil(shownCount / CONTRACTS_PER_PAGE));
  const pastLast = contracts.data !== undefined && pagina > lastPage;
  useEffect(() => {
    if (pastLast) {
      setSearchParams(contractsParams(situacao, lastPage), { replace: true });
    }
  }, [pastLast, situacao, lastPage, setSearchParams]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-2 font-bold">Contratos de fornecimento</h1>
          <p className="text-body text-muted">
            Ordenados pela data limite de aviso mais próxima. Data limite = fim
            da vigência − aviso prévio.
          </p>
        </div>
        <ButtonLink to="/triagem" variant="secondary">
          + Cadastrar contrato pela triagem
        </ButtonLink>
      </div>
      {/* A failed reload keeps the list already on the screen. */}
      {contracts.isPending ? (
        <LoadingState label="Carregando contratos…" />
      ) : contracts.data === undefined ? (
        <ErrorState
          message="Não foi possível carregar os contratos. Tente de novo."
          onRetry={() => void contracts.refetch()}
        />
      ) : (
        <ContractList
          contracts={contracts.data}
          situacao={situacao}
          page={pagina}
          onFilter={(status) => {
            setSearchParams(contractsParams(status), {
              preventScrollReset: true,
            });
          }}
          hrefForPage={(page) => contractsAddress(situacao, page)}
        />
      )}
      <p className="text-caption text-muted">{LEGEND}</p>
    </div>
  );
}
