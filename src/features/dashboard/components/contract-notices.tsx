import { useQuery } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatDate } from "@/shared/lib/format-date";

import { contractNoticesQueryOptions } from "../queries/dashboard-query";
import type { ContractListItem } from "../types/dashboard";
import {
  BLOCKING_WARNING,
  CONTRACT_NOTICES,
  LOADING_NOTICES,
  NOTICES_FAILED,
  noticeCount,
} from "../types/dashboard-messages";

function statusText(contract: ContractListItem): string {
  return contract.situacao === "AVISAR"
    ? `Avisar até ${formatDate(contract.dataLimiteAviso)}`
    : "Prazo de aviso vencido";
}

export function ContractNotices({ client }: { client: ApiClient }) {
  const notices = useQuery(contractNoticesQueryOptions(client, true));

  if (notices.data === undefined) {
    return notices.isError && !notices.isFetching ? (
      <ErrorState
        message={NOTICES_FAILED}
        onRetry={() => void notices.refetch()}
        className="py-4"
      />
    ) : (
      <LoadingState label={LOADING_NOTICES} className="py-4" />
    );
  }

  if (notices.data.length === 0) {
    return null;
  }

  return (
    <Card aria-label={CONTRACT_NOTICES} className="border-primary">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
          {noticeCount(notices.data.length)}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y">
          {notices.data.map((contract) => (
            <li key={contract.id} className="flex flex-col gap-0.5 py-2">
              <span className="font-semibold">
                {contract.cliente.razaoSocial}
              </span>
              <span className="text-body text-muted">
                {`Contrato ${contract.numero} · Data limite do aviso: ${formatDate(contract.dataLimiteAviso)} · ${statusText(contract)}`}
              </span>
              <span className="text-caption">{BLOCKING_WARNING}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
