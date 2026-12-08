import { useQuery } from "@tanstack/react-query";

import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatDate } from "@/shared/lib/format-date";
import { formatMoney } from "@/shared/lib/format-money";

import { overdueReceivablesQueryOptions } from "../queries/dashboard-query";
import {
  LOADING_RECEIVABLES,
  RECEIVABLES_FAILED,
  dayCount,
} from "../types/dashboard-messages";

export function OverdueReceivables({
  client,
  clientId,
  clientName,
}: {
  client: ApiClient;
  clientId: string;
  clientName: string;
}) {
  const receivables = useQuery(
    overdueReceivablesQueryOptions(client, clientId),
  );

  if (receivables.data === undefined) {
    return receivables.isError && !receivables.isFetching ? (
      <ErrorState
        message={RECEIVABLES_FAILED}
        onRetry={() => void receivables.refetch()}
        className="py-4"
      />
    ) : (
      <LoadingState label={LOADING_RECEIVABLES} className="py-4" />
    );
  }

  return (
    <table className="my-2 w-full text-body">
      <caption className="sr-only">{`Títulos vencidos de ${clientName}`}</caption>
      <thead>
        <tr className="text-left text-caption text-muted">
          <th className="py-1 pr-3 font-semibold">Título</th>
          <th className="py-1 pr-3 font-semibold">Vencimento</th>
          <th className="py-1 pr-3 font-semibold">Atraso</th>
          <th className="py-1 text-right font-semibold">Valor</th>
        </tr>
      </thead>
      <tbody>
        {receivables.data.map((receivable) => (
          <tr key={`${receivable.numero}/${String(receivable.parcela)}`}>
            <td className="py-1 pr-3">{`${receivable.numero}/${String(receivable.parcela)}`}</td>
            <td className="py-1 pr-3 tabular-nums">
              {formatDate(receivable.vencimento)}
            </td>
            <td className="py-1 pr-3">{dayCount(receivable.diasEmAtraso)}</td>
            <td className="py-1 text-right tabular-nums">
              {formatMoney(receivable.valorCentavos)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
