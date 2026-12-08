import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { SelectField } from "@/shared/components/ui/select-field";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { cn } from "@/shared/lib/cn";
import { formatMoney } from "@/shared/lib/format-money";
import { paginate } from "@/shared/lib/paginate";

import { overdueClientsQueryOptions } from "../queries/dashboard-query";
import type { OverdueClient } from "../types/dashboard";
import {
  ALL_PORTFOLIOS,
  LOADING_OVERDUE,
  NO_ACTIVE_SALESPERSON,
  NO_OVERDUE,
  NO_OVERDUE_IN_PORTFOLIO,
  OVERDUE_FAILED,
  OVERDUE_TAB,
  SALESPERSON,
  dayCount,
} from "../types/dashboard-messages";
import { OverdueReceivables } from "./overdue-receivables";

const PAGE_SIZE = 25;

type OverduePanelProps = {
  client: ApiClient;
  vendedor: string | undefined;
  pagina: number;
  onSalespersonChange: (vendedor: string) => void;
  hrefForPage: (pagina: number) => string;
};

function salespersonOptions(items: readonly OverdueClient[]) {
  const names = new Map<string, string>();
  for (const item of items) {
    names.set(item.codigoVendedor, item.vendedorNome ?? item.codigoVendedor);
  }
  return [...names]
    .map(([value, label]) => ({ value, label }))
    .sort((first, second) => first.label.localeCompare(second.label, "pt-BR"));
}

export function OverduePanel({
  client,
  vendedor,
  pagina,
  onSalespersonChange,
  hrefForPage,
}: OverduePanelProps) {
  const all = useQuery(overdueClientsQueryOptions(client, undefined));
  const list = useQuery(overdueClientsQueryOptions(client, vendedor));
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());

  const options = salespersonOptions(all.data?.itens ?? []);
  if (vendedor && !options.some((option) => option.value === vendedor)) {
    options.push({ value: vendedor, label: vendedor });
  }

  const toggle = (id: string) => {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  };

  const columns: DataTableColumn<OverdueClient>[] = [
    {
      key: "cliente",
      header: "Cliente",
      cell: (row) => (
        <div className="flex flex-col">
          <button
            type="button"
            aria-expanded={open.has(row.cliente.id)}
            onClick={() => toggle(row.cliente.id)}
            className="inline-flex cursor-pointer items-center gap-1 text-left font-semibold text-primary underline-offset-2 hover:underline"
          >
            {row.cliente.razaoSocial}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 transition-transform",
                open.has(row.cliente.id) && "rotate-180",
              )}
            />
          </button>
          <span className="text-caption text-muted">
            {row.cliente.codigoErp}
          </span>
        </div>
      ),
    },
    {
      key: "vendedor",
      header: "Vendedor",
      cell: (row) => (
        <div className="flex flex-col">
          <span>{row.vendedorNome ?? row.codigoVendedor}</span>
          {row.vendedorNome === null ? (
            <span className="text-caption text-muted">
              {NO_ACTIVE_SALESPERSON}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "vencido",
      header: "Valor vencido",
      align: "end",
      cell: (row) => formatMoney(row.vencidoCentavos),
    },
    {
      key: "atraso",
      header: "Maior atraso",
      align: "end",
      cell: (row) => dayCount(row.maiorAtrasoDias),
    },
  ];

  let content;
  if (list.data === undefined) {
    content =
      list.isError && !list.isFetching ? (
        <ErrorState
          message={OVERDUE_FAILED}
          onRetry={() => void list.refetch()}
        />
      ) : (
        <LoadingState label={LOADING_OVERDUE} />
      );
  } else if (list.data.itens.length === 0) {
    content = (
      <EmptyState message={vendedor ? NO_OVERDUE_IN_PORTFOLIO : NO_OVERDUE} />
    );
  } else {
    const page = paginate(list.data.itens, pagina, PAGE_SIZE);
    content = (
      <>
        <DataTable
          caption={OVERDUE_TAB}
          columns={columns}
          rows={page.items}
          getRowKey={(row) => row.cliente.id}
          rowDetail={(row) =>
            open.has(row.cliente.id) ? (
              <OverdueReceivables
                client={client}
                clientId={row.cliente.id}
                clientName={row.cliente.razaoSocial}
              />
            ) : null
          }
        />
        <Pagination
          page={page.page}
          pageCount={page.pageCount}
          hrefFor={hrefForPage}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SelectField
        label={SALESPERSON}
        className="max-w-80"
        value={vendedor ?? ""}
        options={[{ value: "", label: ALL_PORTFOLIOS }, ...options]}
        onChange={(event) => onSalespersonChange(event.target.value)}
      />
      {content}
    </div>
  );
}
