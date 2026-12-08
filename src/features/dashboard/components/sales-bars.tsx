import { formatMoney } from "@/shared/lib/format-money";

import { NO_SALES } from "../types/dashboard-messages";

export type SalesBar = {
  key: string;
  label: string;
  note?: string;
  centavos: number;
};

export function SalesBars({ bars }: { bars: readonly SalesBar[] }) {
  if (bars.length === 0) {
    return <p className="text-body text-muted">{NO_SALES}</p>;
  }

  const largest = Math.max(...bars.map((bar) => bar.centavos));

  return (
    <ul className="flex flex-col gap-3">
      {bars.map((bar) => {
        const share =
          largest > 0
            ? Math.max(0, Math.round((bar.centavos / largest) * 100))
            : 0;

        return (
          <li key={bar.key} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3">
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-body">{bar.label}</span>
                {bar.note ? (
                  <span className="text-caption text-muted">{bar.note}</span>
                ) : null}
              </span>
              <span className="text-body font-semibold tabular-nums">
                {formatMoney(bar.centavos)}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="h-2 overflow-hidden rounded-[4px] bg-highlight"
            >
              <div
                data-bar
                className="h-full rounded-[4px] bg-primary"
                style={{ width: `${String(share)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
