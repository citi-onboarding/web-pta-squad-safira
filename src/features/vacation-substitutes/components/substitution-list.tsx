import { useState } from "react";

import { Button } from "@/shared/components/ui/button";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format-date";
import type { Paged } from "@/shared/lib/paginate";

import * as text from "../types/substitution-messages";
import type { Substitution } from "../types/substitutions";

// The row is drawn twice (table and phone card); focusing the hidden copy
// does nothing, so the visible control gets the focus.
function takeFocus(element: HTMLElement | null) {
  element?.focus();
}

type SubstitutionListProps = {
  // One page of the substitutions, split in the browser.
  page: Paged<Substitution>;
  hrefForPage: (page: number) => string;
  // The substitution being ended, while the request runs.
  endingId: string | null;
  // The substitution whose end failed for a reason worth retrying.
  failedId: string | null;
  onEnd: (id: string) => void;
};

// The current and future substitutions. "Encerrar" asks first, under the row.
export function SubstitutionList({
  page,
  hrefForPage,
  endingId,
  failedId,
  onEnd,
}: SubstitutionListProps) {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancelledId, setCancelledId] = useState<string | null>(null);

  if (page.total === 0) {
    return <EmptyState message={text.NO_SUBSTITUTION} />;
  }

  const columns: DataTableColumn<Substitution>[] = [
    {
      key: "vendedor",
      header: text.SALESPERSON_FIELD,
      cell: (item) => item.vendedor.nome,
    },
    {
      key: "substituto",
      header: text.SUBSTITUTE_FIELD,
      cell: (item) => item.substituto.nome,
    },
    {
      key: "periodo",
      header: "Período",
      cell: (item) => (
        <span className="tabular-nums">
          {`${formatDate(item.inicio)} a ${formatDate(item.fim)}`}
        </span>
      ),
    },
    {
      key: "situacao",
      header: "Situação",
      cell: (item) => (
        <div className="flex flex-col items-start gap-1">
          <span
            className={cn(
              "inline-flex h-6 items-center rounded-tile border px-2 text-caption font-semibold whitespace-nowrap",
              item.situacao === "EM_VIGOR"
                ? "border-foreground bg-foreground text-background"
                : "border-foreground text-foreground",
            )}
          >
            {text.SITUATION_LABELS[item.situacao]}
          </span>
          {item.motivoSemEfeito === null ? null : (
            <span className="text-caption text-muted">
              {text.noEffectReason(
                item.motivoSemEfeito,
                item.vendedor.nome,
                item.substituto.nome,
              )}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "acao",
      header: "Ação",
      align: "end",
      cell: (item) => (
        <Button
          variant="secondary"
          ref={cancelledId === item.id ? takeFocus : undefined}
          aria-label={text.endLabel(item.vendedor.nome, item.substituto.nome)}
          aria-expanded={confirmingId === item.id}
          disabled={endingId !== null}
          onClick={() => {
            setCancelledId(null);
            setConfirmingId(item.id);
          }}
        >
          {text.END}
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        caption={text.SUBSTITUTIONS_CAPTION}
        columns={columns}
        rows={page.items}
        getRowKey={(item) => item.id}
        rowDetail={(item) =>
          confirmingId === item.id ? (
            <div className="flex flex-col gap-3 py-2">
              <p className="text-body font-semibold">
                {text.endQuestion(item.vendedor.nome, item.substituto.nome)}
              </p>
              {failedId === item.id ? (
                <p role="alert" className="text-body font-semibold text-danger">
                  {text.END_FAILED}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  ref={takeFocus}
                  variant="secondary"
                  disabled={endingId !== null}
                  onClick={() => {
                    setConfirmingId(null);
                    setCancelledId(item.id);
                  }}
                >
                  {text.CANCEL}
                </Button>
                <Button
                  loading={endingId === item.id}
                  onClick={() => {
                    onEnd(item.id);
                  }}
                >
                  {text.CONFIRM_END}
                </Button>
              </div>
            </div>
          ) : null
        }
      />
      <Pagination
        page={page.page}
        pageCount={page.pageCount}
        hrefFor={hrefForPage}
      />
    </div>
  );
}
