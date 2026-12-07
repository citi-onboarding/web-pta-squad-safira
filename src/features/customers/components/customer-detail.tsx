import { ArrowRight } from "lucide-react";
import { useId } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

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
import { RiskChip } from "@/shared/components/ui/risk-chip";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { apiTimestamp, parseAbsolute } from "@/shared/lib/datetime";
import { formatCnpj } from "@/shared/lib/format-cnpj";
import { formatDate } from "@/shared/lib/format-date";
import { formatDateTime } from "@/shared/lib/format-date-time";
import { formatMoney } from "@/shared/lib/format-money";

import type {
  ClientStatus,
  CustomerChurnRisk,
  CustomerProfile,
  OverdueReceivable,
} from "../types/customer";
import { CreditSummary } from "./credit-summary";

type CustomerDetailProps = {
  customer: CustomerProfile;
  // Salespeople and managers create orders and use the triage; finance does
  // not (PRD 4.2).
  canStartOrders: boolean;
  // The list address to return to, with the search the person came from.
  backTo: string;
  // The screen the back link returns to. Without it: "Clientes".
  backLabel?: string;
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
function ChurnRiskCard({ risco }: { risco: CustomerChurnRisk | null }) {
  const titleId = useId();

  if (!risco) {
    return (
      <Card aria-labelledby={titleId}>
        <CardHeader>
          <CardTitle id={titleId}>Risco de deixar de comprar</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-body text-muted">
            O risco de deixar de comprar aparece aqui quando estiver calculado.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card aria-labelledby={titleId}>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle id={titleId}>Risco de deixar de comprar</CardTitle>
        <RiskChip value={risco.faixa} />
      </CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-1">
          <dt className="text-body text-foreground">Motivo principal</dt>
          <dd className="text-title-3 font-semibold text-foreground">
            {risco.motivoPrincipal}
          </dd>
        </dl>
      </CardContent>
      <CardFooter className="flex-wrap justify-between gap-x-6 gap-y-2 border-t pt-4">
        <p className="text-body text-muted tabular-nums">
          {`Calculado em ${formatDateTime(apiTimestamp(risco.calculadoEm))}`}
        </p>
        {/* The deadline and the contact live on the clients at risk page,
            which lists only the high and medium bands. */}
        {risco.faixa !== "BAIXO" && (
          <Link
            to="/clientes-em-risco"
            className="inline-flex min-h-10 items-center gap-1 text-body font-semibold text-primary underline-offset-4 hover:underline"
          >
            Ver contato em Clientes em risco
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        )}
      </CardFooter>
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
  canStartOrders,
  backTo,
  backLabel = "Clientes",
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
        </div>
        {dataTime ? (
          <p className="text-caption text-muted">
            {`Dados de ${formatDateTime(parseAbsolute(dataTime))}`}
          </p>
        ) : null}
      </header>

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

          <ChurnRiskCard risco={customer.risco} />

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
