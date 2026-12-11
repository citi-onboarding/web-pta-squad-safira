import { useEffect, useId, useRef } from "react";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { SelectField } from "@/shared/components/ui/select-field";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatDate } from "@/shared/lib/format-date";
import { formatDay } from "@/shared/lib/format-date-time";
import { paginate } from "@/shared/lib/paginate";

import { DEFAULT_LEAD_DAYS } from "../lib/contract-form";
import {
  CONTRACT_STATUSES,
  contractsWithStatus,
  parseContractStatus,
} from "../lib/contract-status";
import type {
  ContractList as ContractListData,
  ContractListItem,
  ContractNoticeStatus,
} from "@/shared/lib/contract-list";

// About one or two laptop screens of rows, like the client list.
export const CONTRACTS_PER_PAGE = 25;

const STATUS_NAMES: Record<ContractNoticeStatus, string> = {
  EM_DIA: "Em dia",
  AVISAR: "Avisar",
  PRAZO_DE_AVISO_VENCIDO: "Prazo de aviso vencido",
  VENCIDO: "Vencido",
};

const SUMMARY_KEYS = {
  EM_DIA: "emDia",
  AVISAR: "avisar",
  PRAZO_DE_AVISO_VENCIDO: "prazoDeAvisoVencido",
  VENCIDO: "vencido",
} as const;

// What the client loses when the contract ends (RN-10).
const BLOCKING_TEXT: Record<ContractNoticeStatus, string | null> = {
  EM_DIA: null,
  AVISAR: "Ao vencer, o cliente fica bloqueado no ERP.",
  PRAZO_DE_AVISO_VENCIDO: "Ao vencer, o cliente fica bloqueado no ERP.",
  VENCIDO: "Contrato vencido: o cliente fica bloqueado no ERP.",
};

// Dates and day counts never break in the middle (DESIGN.md, "Typography").
const FIGURE = "whitespace-nowrap tabular-nums";

function statusText(contract: ContractListItem): string {
  return contract.situacao === "AVISAR"
    ? `Avisar até ${formatDate(contract.dataLimiteAviso)}`
    : STATUS_NAMES[contract.situacao];
}

function days(count: number): string {
  return count === 1 ? "1 dia" : `${String(count)} dias`;
}

function Tag({ children }: { children: string }) {
  return (
    <span className="rounded-tile border border-muted px-1.5 text-caption whitespace-nowrap text-muted">
      {children}
    </span>
  );
}

const COLUMNS: DataTableColumn<ContractListItem>[] = [
  {
    key: "cliente",
    header: "Cliente",
    cell: (contract) => (
      <span className="flex flex-col">
        <span className="font-semibold">{contract.cliente.razaoSocial}</span>
        <span className={`${FIGURE} text-caption text-muted`}>
          {contract.cliente.codigoErp}
        </span>
      </span>
    ),
  },
  {
    key: "contrato",
    header: "Contrato",
    cell: (contract) => (
      <span className="flex flex-col gap-1">
        <span className="whitespace-nowrap">{contract.numero}</span>
        {contract.temAditivo ||
        contract.renovacaoAutomatica ||
        contract.antecedenciaAvisoDias > DEFAULT_LEAD_DAYS ? (
          <span className="flex flex-wrap gap-1">
            {contract.temAditivo ? <Tag>com aditivo</Tag> : null}
            {contract.renovacaoAutomatica ? <Tag>renov. automática</Tag> : null}
            {contract.antecedenciaAvisoDias > DEFAULT_LEAD_DAYS ? (
              <Tag>{`avisa ${String(contract.antecedenciaAvisoDias)} dias antes`}</Tag>
            ) : null}
          </span>
        ) : null}
      </span>
    ),
  },
  {
    key: "fim",
    header: "Fim da vigência",
    cell: (contract) => (
      <span className={FIGURE}>{formatDate(contract.fim)}</span>
    ),
  },
  {
    key: "avisoPrevio",
    header: "Aviso prévio",
    cell: (contract) => (
      <span className={FIGURE}>{days(contract.avisoPrevioDias)}</span>
    ),
  },
  {
    key: "dataLimite",
    header: "Data limite de aviso",
    cell: (contract) => (
      <span className={FIGURE}>{formatDate(contract.dataLimiteAviso)}</span>
    ),
  },
  {
    key: "situacao",
    header: "Situação",
    cell: (contract) => {
      const blocking = BLOCKING_TEXT[contract.situacao];
      return (
        <span className="flex flex-col items-start gap-1">
          <StatusChip status={contract.situacao} label={statusText(contract)} />
          {blocking ? (
            <span className="text-caption text-muted">{blocking}</span>
          ) : null}
        </span>
      );
    },
  },
];

type ContractListProps = {
  contracts: ContractListData;
  // The status chosen in the filter; `null` shows every contract.
  situacao: ContractNoticeStatus | null;
  page: number;
  onFilter: (situacao: ContractNoticeStatus | null) => void;
  hrefForPage: (page: number) => string;
};

// E03: who handled each notice, from the whole list, whatever the filter.
function HandledNotices({ contracts }: { contracts: ContractListItem[] }) {
  const headingId = useId();
  const handled = contracts.flatMap((contract) =>
    contract.avisoTratadoEm !== null && contract.avisoTratadoPorNome !== null
      ? [
          {
            id: contract.id,
            text: `Contrato ${contract.numero}: tratado por ${contract.avisoTratadoPorNome} em ${formatDay(parseAbsolute(contract.avisoTratadoEm))}`,
          },
        ]
      : [],
  );

  if (handled.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="text-title-3 font-semibold">
        Avisos tratados
      </h2>
      <ul className="flex flex-col gap-1 text-body">
        {handled.map((item) => (
          <li key={item.id}>{item.text}</li>
        ))}
      </ul>
    </section>
  );
}

export function ContractList({
  contracts,
  situacao,
  page,
  onFilter,
  hrefForPage,
}: ContractListProps) {
  const results = paginate(
    contractsWithStatus(contracts.contratos, situacao),
    page,
    CONTRACTS_PER_PAGE,
  );
  const { resumo } = contracts;
  const total =
    resumo.emDia + resumo.avisar + resumo.prazoDeAvisoVencido + resumo.vencido;

  // After a page change the focus goes to the top of the new page, which
  // tells screen readers the page; a new filter keeps it in the filter.
  const top = useRef<HTMLParagraphElement>(null);
  const shown = useRef({ page: results.page, situacao });
  useEffect(() => {
    if (
      shown.current.situacao === situacao &&
      shown.current.page !== results.page
    ) {
      top.current?.focus();
    }
    shown.current = { page: results.page, situacao };
  }, [results.page, situacao]);

  return (
    <div className="flex flex-col gap-4">
      <div className="max-w-xs">
        <SelectField
          label="Situação"
          value={situacao ?? ""}
          options={[
            { value: "", label: `Todas (${String(total)})` },
            ...CONTRACT_STATUSES.map((status) => ({
              value: status,
              label: `${STATUS_NAMES[status]} (${String(resumo[SUMMARY_KEYS[status]])})`,
            })),
          ]}
          onChange={(event) => {
            onFilter(parseContractStatus(event.target.value));
          }}
        />
      </div>
      <p ref={top} tabIndex={-1} className="sr-only">
        {`Página ${String(results.page)} de ${String(results.pageCount)}.`}
      </p>
      {results.total === 0 ? (
        <EmptyState
          message={
            situacao === null
              ? "Nenhum contrato cadastrado."
              : "Nenhum contrato nesta situação."
          }
        />
      ) : (
        <>
          <DataTable
            caption="Contratos de fornecimento"
            columns={COLUMNS}
            rows={results.items}
            getRowKey={(contract) => contract.id}
          />
          <Pagination
            page={results.page}
            pageCount={results.pageCount}
            hrefFor={hrefForPage}
          />
        </>
      )}
      <HandledNotices contracts={contracts.contratos} />
    </div>
  );
}
