import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";

import { Button, ButtonLink } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/cn";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDay } from "@/shared/lib/format-date-time";
import { formatMoney } from "@/shared/lib/format-money";

import { dayAndMonth } from "../lib/week";
import type { WeeklySummary } from "../types/dashboard";
import {
  BY_SALESPERSON,
  BY_STATE,
  CURRENT_WEEK,
  HIGH_RISK,
  NEGATIVE_PREVIOUS_SALES,
  NEXT_WEEK,
  NO_ACTIVE_SALESPERSON,
  NO_PREVIOUS_SALES,
  OVERDUE_TAB,
  PREVIOUS_WEEK,
  RISK_NOT_CALCULATED,
  SEE_LIST,
  TODAY,
  WEEK_SALES,
  WEEK_SALES_SUBTITLE,
  clientCount,
} from "../types/dashboard-messages";
import { SalesBars } from "./sales-bars";
import { SalesGauge } from "./sales-gauge";

type WeekNavigationProps = {
  week: WeeklySummary["semana"];
  isCurrent: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

export function WeekNavigation({
  week,
  isCurrent,
  onPrevious,
  onNext,
}: WeekNavigationProps) {
  const { inicio, fim } = week;
  const heading = `Semana de ${dayAndMonth(inicio)} a ${dayAndMonth(fim)}`;

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="secondary"
        className="w-11 px-0"
        aria-label={PREVIOUS_WEEK}
        onClick={onPrevious}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      <h2 className="text-title-3 font-semibold">
        {isCurrent ? `${heading} ${CURRENT_WEEK}` : heading}
      </h2>
      <Button
        variant="secondary"
        className="w-11 px-0"
        aria-label={NEXT_WEEK}
        disabled={isCurrent}
        onClick={onNext}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  );
}

function formatPercent(value: number): string {
  return Math.abs(value).toFixed(1).replace(".", ",");
}

function Variation({ summary }: { summary: WeeklySummary }) {
  const { variacaoPercentual: variation, semanaAnterior } = summary;

  if (variation === null) {
    return (
      <p className="text-body text-muted">
        {semanaAnterior.vendasCentavos < 0
          ? NEGATIVE_PREVIOUS_SALES
          : NO_PREVIOUS_SALES}
      </p>
    );
  }

  const shown = Math.round(variation * 10) / 10;
  const difference = Math.abs(
    summary.vendasCentavos - semanaAnterior.vendasCentavos,
  );
  const comparison = `${formatPercent(shown)}% · ${formatMoney(difference)}`;
  const arrow = shown > 0 ? "▲ " : shown < 0 ? "▼ " : "";
  const spoken =
    shown > 0 ? "alta de " : shown < 0 ? "queda de " : "sem variação, ";

  return (
    <p className="text-body font-semibold tabular-nums">
      <span aria-hidden="true">{`${arrow}${comparison}`}</span>
      <span className="sr-only">{`${spoken}${comparison}`}</span>
    </p>
  );
}

function PanelCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const id = useId();

  return (
    <Card aria-labelledby={id}>
      <CardHeader>
        <CardTitle id={id}>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">{children}</CardContent>
    </Card>
  );
}

export function WeekPanel({
  summary,
  isLoading,
  onOpenOverdue,
  riskListPath,
}: {
  summary: WeeklySummary;
  isLoading: boolean;
  onOpenOverdue: () => void;
  // The page "Clientes em risco" (FRONT-10), given by the app: a feature does
  // not import another one.
  riskListPath: string;
}) {
  const { clientesEmAtraso: overdue, clientesEmRisco: risk } = summary;

  return (
    <div
      aria-busy={isLoading}
      className={cn(
        "grid gap-4 transition-opacity lg:grid-cols-2",
        isLoading && "opacity-60",
      )}
    >
      <PanelCard title={WEEK_SALES}>
        <p className="text-body text-muted">{WEEK_SALES_SUBTITLE}</p>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
          <SalesGauge
            currentCentavos={summary.vendasCentavos}
            previousCentavos={summary.semanaAnterior.vendasCentavos}
          />
          <div className="flex flex-col gap-1">
            <p className="text-title-2 font-bold tabular-nums">
              {formatMoney(summary.vendasCentavos)}
            </p>
            <Variation summary={summary} />
            <p className="text-body text-muted tabular-nums">
              {`Semana anterior: ${formatMoney(summary.semanaAnterior.vendasCentavos)}`}
            </p>
          </div>
        </div>
      </PanelCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <PanelCard title={OVERDUE_TAB}>
          <p className="text-caption font-semibold text-muted">{TODAY}</p>
          <p className="text-title-3 font-semibold">
            {clientCount(overdue.quantidade)}
          </p>
          <p className="text-body tabular-nums">
            {`${formatMoney(overdue.vencidoCentavos)} vencidos`}
          </p>
          <Button
            variant="secondary"
            className="self-start"
            onClick={onOpenOverdue}
          >
            {SEE_LIST}
          </Button>
        </PanelCard>

        <PanelCard title={HIGH_RISK}>
          <p className="text-caption font-semibold text-muted">{TODAY}</p>
          {risk.calculadoEm === null ? (
            <p className="text-body text-muted">{RISK_NOT_CALCULATED}</p>
          ) : (
            <>
              <p className="text-title-3 font-semibold">
                {clientCount(risk.alto)}
              </p>
              <p className="text-body">{`${String(risk.alto + risk.medio)} entre alto e médio`}</p>
              <p className="text-caption text-muted">
                {`Calculado em ${formatDay(apiTimestamp(risk.calculadoEm))}`}
              </p>
              <ButtonLink
                variant="secondary"
                to={riskListPath}
                className="self-start"
              >
                {SEE_LIST}
              </ButtonLink>
            </>
          )}
        </PanelCard>
      </div>

      <PanelCard title={BY_SALESPERSON}>
        <SalesBars
          bars={summary.porVendedor.map((entry) => ({
            key: entry.codigoVendedor,
            label: entry.vendedorNome ?? entry.codigoVendedor,
            note:
              entry.vendedorNome === null ? NO_ACTIVE_SALESPERSON : undefined,
            centavos: entry.vendasCentavos,
          }))}
        />
      </PanelCard>

      <PanelCard title={BY_STATE}>
        <SalesBars
          bars={summary.porUf.map((entry) => ({
            key: entry.uf,
            label: entry.uf,
            centavos: entry.vendasCentavos,
          }))}
        />
      </PanelCard>
    </div>
  );
}
