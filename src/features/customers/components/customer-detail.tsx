import { useId } from "react";
import type { ReactNode } from "react";

import { BackLink } from "@/shared/components/ui/back-link";
import { Button, ButtonLink } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { DataTable } from "@/shared/components/ui/data-table";
import { ExpiredContractBanner } from "@/shared/components/ui/expired-contract-banner";
import { PortfolioLabel } from "@/shared/components/ui/portfolio-label";
import { RiskChip } from "@/shared/components/ui/risk-chip";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { apiTimestamp, parseAbsolute } from "@/shared/lib/datetime";
import { formatCnpj } from "@/shared/lib/format-cnpj";
import { formatDate } from "@/shared/lib/format-date";
import { formatDateTime } from "@/shared/lib/format-date-time";
import { formatMoney } from "@/shared/lib/format-money";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";

import type {
  ClientStatus,
  CustomerChurnRisk,
  CustomerProfile,
  OverdueReceivable,
} from "../types/customer";
import { CreditSummary } from "./credit-summary";

type CustomerDetailProps = {
  customer: CustomerProfile;
  // The portfolios the salesperson covers today (S3T18).
  coverages?: readonly ActiveSubstitution[];
  // Salespeople and managers create orders and use the triage; finance does
  // not (PRD 4.2).
  canStartOrders: boolean;
  // The list address to return to, with the search the person came from.
  backTo: string;
  // The screen the back link returns to. Without it: "Clientes".
  backLabel?: string;
  // The contact state of the churn risk, given by the page (FRONT-10).
  riskContact?: ReactNode;
  // The block "Pedidos deste cliente no portal" (CustomerOrders).
  orders: ReactNode;
};

// RN-02: only an active client can receive a new order.
const BLOCKED_REASON: Record<Exclude<ClientStatus, "ATIVO">, string> = {
  BLOQUEADO: "Cliente bloqueado: não pode receber pedido novo.",
  INATIVO: "Cliente inativo: não pode receber pedido novo.",
};

const overdueColumns = [
  { key: "numero", header: "Título", cell: (t: OverdueReceivable) => t.numero },
  {
    key: "parcela",
    header: "Parcela",
    cell: (t: OverdueReceivable) => String(t.parcela),
  },
  {
    key: "vencimento",
    header: "Vencimento",
    cell: (t: OverdueReceivable) => formatDate(t.vencimento),
  },
  {
    key: "atraso",
    header: "Dias de atraso",
    align: "end" as const,
    cell: (t: OverdueReceivable) =>
      t.diasEmAtraso === 1 ? "1 dia" : `${String(t.diasEmAtraso)} dias`,
  },
  {
    key: "valor",
    header: "Valor",
    align: "end" as const,
    cell: (t: OverdueReceivable) => formatMoney(t.valorCentavos),
  },
];

// RN-20, US-004: the latest churn risk, any band, with its reason and date.
// One card for both cases, so the contact slot keeps its place (and the
// focus inside it) when the profile is read again with or without a risk.
function ChurnRiskCard({
  risco,
  contact,
}: {
  risco: CustomerChurnRisk | null;
  contact: ReactNode;
}) {
  const titleId = useId();

  return (
    <Card aria-labelledby={titleId}>
      <CardHeader
        className={
          risco ? "flex-row flex-wrap items-center gap-x-3 gap-y-2" : undefined
        }
      >
        <CardTitle id={titleId}>Risco de deixar de comprar</CardTitle>
        {risco ? <RiskChip value={risco.faixa} /> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {risco ? (
          <dl className="flex flex-col gap-1">
            <dt className="text-body font-semibold text-foreground">
              Motivo principal
            </dt>
            <dd className="text-body text-foreground">
              {risco.motivoPrincipal}
            </dd>
          </dl>
        ) : (
          <p className="text-body text-muted">
            O risco de deixar de comprar aparece aqui quando estiver calculado.
          </p>
        )}
        {contact}
      </CardContent>
      {risco ? (
        <CardFooter className="border-t pt-4">
          <p className="text-body text-muted tabular-nums">
            {`Calculado em ${formatDateTime(apiTimestamp(risco.calculadoEm))}`}
          </p>
        </CardFooter>
      ) : null}
    </Card>
  );
}

function OrderActions({ customer }: { customer: CustomerProfile }) {
  const reasonId = useId();
  const triage = (
    <ButtonLink variant="secondary" to={`/triagem?cliente=${customer.id}`}>
      Subir documento na triagem
    </ButtonLink>
  );

  if (customer.status !== "ATIVO") {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Button disabled aria-describedby={reasonId}>
            + Novo pedido
          </Button>
          {triage}
        </div>
        <p id={reasonId} className="text-body font-medium">
          {BLOCKED_REASON[customer.status]}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <ButtonLink to={`/pedidos/novo?cliente=${customer.id}`}>
        + Novo pedido
      </ButtonLink>
      {triage}
    </div>
  );
}

export function CustomerDetail({
  customer,
  coverages = [],
  canStartOrders,
  backTo,
  backLabel = "Clientes",
  riskContact,
  orders,
}: CustomerDetailProps) {
  const dataTime = customer.ultimaSincronizacao.clientesEm;
  const facts = [
    ["Código", customer.codigoErp],
    ["CNPJ", formatCnpj(customer.cnpj)],
    ["Segmento", customer.segmento],
    ["Cidade/UF", `${customer.cidade}/${customer.uf}`],
    ["Vendedor", customer.vendedorNome ?? customer.codigoVendedor],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <BackLink to={backTo} label={backLabel} />

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-title-2 font-bold">{customer.razaoSocial}</h1>
          <StatusChip status={customer.status} />
          <PortfolioLabel
            coverages={coverages}
            codigoVendedor={customer.codigoVendedor}
          />
        </div>
        {dataTime ? (
          <p className="text-caption text-muted">
            {`Dados de ${formatDateTime(parseAbsolute(dataTime))}`}
          </p>
        ) : null}
      </header>

      <ExpiredContractBanner date={customer.contratoVencidoEm} />

      {/* The available limit comes first, so on the phone it sits right under
          the name; on large screens it moves to its own column on the right
          and stops 1.5rem below the fixed header (h-16), not under it. */}
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <CreditSummary
          credito={customer.credito}
          className="lg:sticky lg:top-22 lg:col-start-2 lg:row-start-1"
        />

        <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-1">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-body">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted">{label}</dt>
                <dd className="tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          {canStartOrders ? <OrderActions customer={customer} /> : null}

          <ChurnRiskCard risco={customer.risco} contact={riskContact} />

          <section className="flex flex-col gap-3">
            <h2 className="text-title-3 font-semibold">Títulos vencidos</h2>
            {customer.titulosVencidos.length === 0 ? (
              <p className="text-body text-muted">Nenhum título vencido.</p>
            ) : (
              <DataTable
                caption="Títulos vencidos"
                columns={overdueColumns}
                rows={customer.titulosVencidos}
                getRowKey={(t) => `${t.numero}-${String(t.parcela)}`}
              />
            )}
          </section>

          {orders}
        </div>
      </div>
    </div>
  );
}
