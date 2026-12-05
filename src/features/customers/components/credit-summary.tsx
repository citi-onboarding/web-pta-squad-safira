import { TriangleAlert } from "lucide-react";
import { useId } from "react";

import { Card, CardContent } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/cn";
import { formatMoney } from "@/shared/lib/format-money";

import type { CreditPosition } from "../types/customer";

type CreditSummaryProps = {
  credito: CreditPosition;
  className?: string;
};

// Share of the limit already taken by unpaid receivables and by the orders
// sent and not billed yet (BACK-07), from 0 to 100.
function usedPercent({
  limiteCreditoCentavos,
  emAbertoCentavos,
  vencidoCentavos,
  pedidosNaoFaturadosCentavos,
}: CreditPosition): number {
  const used = emAbertoCentavos + vencidoCentavos + pedidosNaoFaturadosCentavos;

  if (limiteCreditoCentavos <= 0) {
    return used > 0 ? 100 : 0;
  }

  return Math.min(100, Math.round((used / limiteCreditoCentavos) * 100));
}

// RN-01: the amounts come from the back end and are shown as they are; the
// screen only works out the share of the limit used, to draw the bar.
export function CreditSummary({ credito, className }: CreditSummaryProps) {
  const titleId = useId();
  const percent = usedPercent(credito);
  const aboveLimit = credito.limiteDisponivelCentavos < 0;

  const sum = [
    ["Limite de crédito", credito.limiteCreditoCentavos],
    ["Em aberto", credito.emAbertoCentavos],
    ["Vencido", credito.vencidoCentavos],
    ["Pedidos enviados não faturados", credito.pedidosNaoFaturadosCentavos],
  ] as const;

  return (
    <Card aria-labelledby={titleId} className={className}>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id={titleId} className="text-caption font-semibold text-muted">
            Limite disponível
          </h2>
          <p className="text-title-1 font-bold tabular-nums">
            {formatMoney(credito.limiteDisponivelCentavos)}
          </p>
          {aboveLimit ? (
            <p className="flex items-center gap-2 text-body font-semibold text-foreground">
              <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
              Acima do limite
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <div
            aria-hidden="true"
            className="h-2 overflow-hidden rounded-tile bg-highlight"
          >
            <div
              className={cn("h-full bg-primary", aboveLimit && "bg-foreground")}
              style={{ width: `${String(percent)}%` }}
            />
          </div>
          <p className="text-caption text-muted">{`Usado: ${String(percent)}% do limite`}</p>
        </div>

        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t pt-3 text-body">
          {sum.map(([label, cents], index) => (
            <div key={label} className="contents">
              <dt className="text-muted">
                {index === 0 ? null : <span aria-hidden="true">− </span>}
                <span>{label}</span>
              </dt>
              <dd className="text-right tabular-nums">{formatMoney(cents)}</dd>
            </div>
          ))}
          {/* One continuous line above the result, across both columns. */}
          <div className="col-span-2 mt-1 grid grid-cols-subgrid border-t pt-2 font-semibold">
            <dt>
              <span aria-hidden="true">= </span>
              <span>Disponível</span>
            </dt>
            <dd className="text-right tabular-nums">
              {formatMoney(credito.limiteDisponivelCentavos)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
