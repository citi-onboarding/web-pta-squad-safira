import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { Modal } from "@/shared/components/ui/modal";
import { formatMoney } from "@/shared/lib/format-money";

import {
  BACK_TO_ORDER,
  CONFIRM_PRICES,
  NEW_TOTAL,
  PREVIOUS_TOTAL,
  PRICE_BEFORE,
  PRICE_NOW,
  PRICES_CHANGED_TITLE,
  PRICES_TABLE_CAPTION,
  PRODUCT,
  pricesChangedMessage,
} from "../types/order-messages";
import type { SubmissionProblem } from "../types/orders";

type PricesChanged = Extract<SubmissionProblem, { codigo: "PRECOS_MUDARAM" }>;
// The key tells apart two rows of the same product.
type ChangedItem = PricesChanged["itens"][number] & { key: string };

type PriceChangeModalProps = {
  problem: PricesChanged | null;
  // The confirmation is being sent: the dialog cannot close (RN-07).
  sending: boolean;
  onConfirm: (totalConfirmadoCentavos: number) => void;
  onBack: () => void;
};

const columns: DataTableColumn<ChangedItem>[] = [
  { key: "produto", header: PRODUCT, cell: (item) => item.produto },
  {
    key: "antes",
    header: PRICE_BEFORE,
    align: "end",
    cell: (item) => formatMoney(item.antesCentavos),
  },
  {
    key: "agora",
    header: PRICE_NOW,
    align: "end",
    cell: (item) => formatMoney(item.agoraCentavos),
  },
];

// New prices are sent only after "Confirmar novos preços e enviar" (RN-05).
export function PriceChangeModal({
  problem,
  sending,
  onConfirm,
  onBack,
}: PriceChangeModalProps) {
  return (
    <Modal
      open={problem !== null}
      onOpenChange={(open) => {
        if (!open) onBack();
      }}
      title={PRICES_CHANGED_TITLE}
      description={
        problem === null
          ? undefined
          : pricesChangedMessage(problem.itens.length)
      }
      cancelLabel={BACK_TO_ORDER}
      actionLabel={CONFIRM_PRICES}
      actionLoading={sending}
      onAction={() => {
        if (problem !== null) onConfirm(problem.novoTotalCentavos);
      }}
    >
      {problem === null ? null : (
        <div className="flex flex-col gap-3">
          {problem.itens.length === 0 ? null : (
            <DataTable
              caption={PRICES_TABLE_CAPTION}
              columns={columns}
              rows={problem.itens.map((item, index) => ({
                ...item,
                key: `${String(index)}-${item.produto}`,
              }))}
              getRowKey={(item) => item.key}
            />
          )}
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-body tabular-nums">
            <dt>{PREVIOUS_TOTAL}</dt>
            <dd className="text-right">
              {formatMoney(problem.totalAnteriorCentavos)}
            </dd>
            <dt className="font-bold">{NEW_TOTAL}</dt>
            <dd className="text-right font-bold">
              {formatMoney(problem.novoTotalCentavos)}
            </dd>
          </dl>
        </div>
      )}
    </Modal>
  );
}
