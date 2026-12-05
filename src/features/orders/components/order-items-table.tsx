import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useId } from "react";
import type { ReactNode, Ref } from "react";

import { Button } from "@/shared/components/ui/button";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { FieldMessage } from "@/shared/components/ui/field-message";
import { Input } from "@/shared/components/ui/input";
import { formatMoney } from "@/shared/lib/format-money";

import {
  MAX_LINE_QUANTITY,
  MAX_LINES,
  isValidLineQuantity,
  isValidQuantity,
  lineQuantityError,
} from "../types/order-lines";
import type { EditableLine } from "../types/order-lines";
import { NO_ITEMS } from "../types/order-messages";
import type { OrderItem } from "../types/orders";

type OrderItemsTableProps = {
  // The section, so the screen can focus a marked quantity.
  ref?: Ref<HTMLElement>;
  lines: readonly EditableLine[];
  // The lines of the server's latest answer, by product.
  savedItems: ReadonlyMap<string, OrderItem>;
  onQuantityChange: (produtoId: string, quantity: string) => void;
  onRemove: (produtoId: string) => void;
};

// Phones never show the browser's number arrows, so the field draws its own.
// Typing stays the main way to set a quantity: each arrow is half the field.
function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex flex-1 cursor-pointer items-center justify-center rounded-tile text-muted hover:text-foreground disabled:cursor-not-allowed disabled:text-disabled-fg"
    >
      {children}
    </button>
  );
}

function QuantityCell({
  line,
  onChange,
}: {
  line: EditableLine;
  onChange: (quantity: string) => void;
}) {
  const messageId = useId();
  const error = lineQuantityError(line.quantidade);
  const valid = error === null;
  // The arrows step from a whole number; from anything else they start at 1.
  const current = isValidQuantity(line.quantidade)
    ? Number(line.quantidade)
    : null;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="relative w-24">
        <Input
          type="number"
          min={1}
          max={MAX_LINE_QUANTITY}
          step={1}
          inputMode="numeric"
          aria-label={`Quantidade de ${line.descricao}`}
          aria-invalid={!valid || undefined}
          aria-describedby={valid ? undefined : messageId}
          value={line.quantidade}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          className="[appearance:textfield] pr-8 text-right tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <div className="absolute inset-y-px right-px flex w-7 flex-col">
          <StepButton
            label={`Aumentar quantidade de ${line.descricao}`}
            disabled={current !== null && current >= MAX_LINE_QUANTITY}
            onClick={() => {
              onChange(String(current === null ? 1 : current + 1));
            }}
          >
            <ChevronUp aria-hidden="true" className="size-4" />
          </StepButton>
          <StepButton
            label={`Diminuir quantidade de ${line.descricao}`}
            disabled={current === null || current <= 1}
            onClick={() => {
              onChange(String(current === null ? 1 : current - 1));
            }}
          >
            <ChevronDown aria-hidden="true" className="size-4" />
          </StepButton>
        </div>
      </div>
      {valid ? null : <FieldMessage id={messageId}>{error}</FieldMessage>}
    </div>
  );
}

// The server prices the lines: a subtotal shows only once the server has
// answered for the quantity on screen, and an invalid quantity shows "—".
function subtotalOf(line: EditableLine, saved: OrderItem | undefined) {
  if (
    !isValidLineQuantity(line.quantidade) ||
    saved === undefined ||
    saved.quantidade !== Number(line.quantidade)
  ) {
    return "—";
  }
  return formatMoney(saved.subtotalCentavos);
}

export function OrderItemsTable({
  ref,
  lines,
  savedItems,
  onQuantityChange,
  onRemove,
}: OrderItemsTableProps) {
  const titleId = useId();
  const columns: DataTableColumn<EditableLine>[] = [
    { key: "codigo", header: "Código", cell: (line) => line.codigoErp },
    { key: "produto", header: "Produto", cell: (line) => line.descricao },
    { key: "un", header: "Un", cell: (line) => line.unidade },
    {
      key: "preco",
      header: "Preço de tabela",
      align: "end",
      mobileDividerBefore: true,
      cell: (line) =>
        formatMoney(
          savedItems.get(line.produtoId)?.precoUnitarioCentavos ??
            line.precoTabelaCentavos,
        ),
    },
    {
      key: "qtd",
      header: "Qtd",
      align: "end",
      cell: (line) => (
        <QuantityCell
          line={line}
          onChange={(quantity) => {
            onQuantityChange(line.produtoId, quantity);
          }}
        />
      ),
    },
    {
      key: "subtotal",
      header: "Subtotal",
      align: "end",
      mobileDividerBefore: true,
      cell: (line) => subtotalOf(line, savedItems.get(line.produtoId)),
    },
    {
      key: "remover",
      header: "",
      align: "end",
      cell: (line) => (
        <Button
          variant="secondary"
          aria-label="Remover"
          className="w-11 px-0"
          onClick={() => {
            onRemove(line.produtoId);
          }}
        >
          <X aria-hidden="true" />
        </Button>
      ),
    },
  ];

  return (
    <section
      ref={ref}
      aria-labelledby={titleId}
      className="flex flex-col gap-3"
    >
      <h2 id={titleId} className="text-title-3 font-semibold">
        {`Itens do pedido (${String(lines.length)}/${String(MAX_LINES)})`}
      </h2>
      {lines.length === 0 ? (
        <EmptyState message={NO_ITEMS} />
      ) : (
        <DataTable
          caption="Itens do pedido"
          columns={columns}
          rows={lines}
          getRowKey={(line) => line.produtoId}
          mobileAction={{ key: "remover", beside: "subtotal" }}
        />
      )}
    </section>
  );
}
