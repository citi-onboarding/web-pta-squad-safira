import { useId } from "react";

import { StatusChip } from "@/shared/components/ui/status-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDateTime } from "@/shared/lib/format-date-time";

import { FROM_STATUS, STATUS_HISTORY } from "../types/order-messages";
import type { OrderStatusChange } from "../types/orders";

type StatusHistoryProps = {
  changes: readonly OrderStatusChange[];
};

// "Histórico de status" (RN-12): every change, newest first by date, whatever
// the order the API lists them in. Statuses only as chips.
export function StatusHistory({ changes }: StatusHistoryProps) {
  const titleId = useId();
  const newestFirst = changes
    .map((change) => ({ change, at: apiTimestamp(change.em) }))
    .sort((a, b) => b.at - a.at);

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="text-title-3 font-semibold">
        {STATUS_HISTORY}
      </h2>
      <ol aria-labelledby={titleId} className="flex flex-col gap-4">
        {newestFirst.map(({ change, at }) => (
          <li
            key={`${change.em}-${change.de ?? "-"}-${change.para}`}
            className="flex flex-col gap-1 border-l-2 border-muted pl-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <StatusChip status={change.para} />
              {change.de === null ? null : (
                <>
                  <span className="text-caption text-muted">{FROM_STATUS}</span>
                  <StatusChip status={change.de} />
                </>
              )}
            </div>
            <p className="text-caption text-muted tabular-nums">
              {`${formatDateTime(at)} · ${change.usuario.nome}`}
            </p>
            {change.motivo === null ? null : (
              <p className="text-body">{change.motivo}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
