import { useEffect, useRef } from "react";

import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { apiTimestamp } from "@/shared/lib/datetime";
import { formatDateTime } from "@/shared/lib/format-date-time";
import { lastPage } from "@/shared/lib/paginate";

import { NO_SYNC_RUN_YET, SYNC_LOG_CAPTION } from "../types/sync-messages";
import type { SyncRun, SyncRunPage } from "../types/sync-runs";

type SyncRunListProps = {
  // The page the API returned.
  page: SyncRunPage;
  hrefForPage: (page: number) => string;
};

// The texts come from the server as they are; only the start is formatted,
// in Recife time.
const columns: DataTableColumn<SyncRun>[] = [
  {
    key: "inicio",
    header: "Início",
    cell: (run) => (
      <span className="whitespace-nowrap tabular-nums">
        {formatDateTime(apiTimestamp(run.iniciouEm))}
      </span>
    ),
  },
  { key: "tipo", header: "Tipo", cell: (run) => run.tipo },
  {
    key: "resultado",
    header: "Resultado",
    cell: (run) => (
      <StatusChip status={run.resultado} label={run.resultadoTexto} />
    ),
  },
  { key: "detalhe", header: "Detalhe", cell: (run) => run.detalhe },
];

export function SyncRunList({ page, hrefForPage }: SyncRunListProps) {
  // After a page change the focus goes to the top of the new page, where
  // screen readers also hear the page number, as in the order list.
  const top = useRef<HTMLParagraphElement>(null);
  const shownPage = useRef(page.pagina);
  useEffect(() => {
    if (shownPage.current !== page.pagina) {
      top.current?.focus();
    }
    shownPage.current = page.pagina;
  }, [page.pagina]);

  if (page.itens.length === 0) {
    return <EmptyState message={NO_SYNC_RUN_YET} />;
  }

  const pageCount = lastPage(page.total, page.tamanhoPagina);

  return (
    <div className="flex flex-col gap-4">
      {pageCount > 1 ? (
        <p ref={top} tabIndex={-1} className="sr-only">
          {`Página ${String(page.pagina)} de ${String(pageCount)}.`}
        </p>
      ) : null}
      <DataTable
        caption={SYNC_LOG_CAPTION}
        columns={columns}
        rows={page.itens}
        // The contract has no cycle id, and two cycles may share start and
        // type, so the key is the row position alone.
        getRowKey={(_run, index) => String(index)}
      />
      <Pagination
        page={page.pagina}
        pageCount={pageCount}
        hrefFor={hrefForPage}
      />
    </div>
  );
}
