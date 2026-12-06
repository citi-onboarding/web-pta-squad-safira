import { Minus, Plus, X } from "lucide-react";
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
  // While sending and after a send error the items stay as they were sent.
  disabled?: boolean;
};

// Phones never show the browser's number arrows, so on the phone card the
// field gets its own − and + buttons beside it, each a 44 px touch target
// (DESIGN.md). The desktop table keeps the browser's arrows and its width.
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
    <Button
      variant="secondary"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="w-11 px-0 md:hidden"
    >
      {children}
    </Button>
  );
}

function QuantityCell({
  line,
  onChange,
  disabled,
}: {
  line: EditableLine;
  onChange: (quantity: string) => void;
  disabled: boolean;
}) {
  const messageId = useId();
  const error = lineQuantityError(line.quantidade);
  const valid = error === null;
  // The − and + buttons step from a whole number; from anything else they
  // start at 1.
  const current = isValidQuantity(line.quantidade)
    ? Number(line.quantidade)
    : null;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1">
        <StepButton
          label={`Diminuir quantidade de ${line.descricao}`}
          disabled={disabled || current === null || current <= 1}
          onClick={() => {
            onChange(String(current === null ? 1 : current - 1));
          }}
        >
          <Minus aria-hidden="true" className="size-4" />
        </StepButton>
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
          disabled={disabled}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          className="w-20 [appearance:textfield] text-right tabular-nums md:w-24 md:[appearance:auto] [&::-webkit-inner-spin-button]:appearance-none md:[&::-webkit-inner-spin-button]:appearance-auto [&::-webkit-outer-spin-button]:appearance-none md:[&::-webkit-outer-spin-button]:appearance-auto"
        />
        <StepButton
          label={`Aumentar quantidade de ${line.descricao}`}
          disabled={
            disabled || (current !== null && current >= MAX_LINE_QUANTITY)
          }
          onClick={() => {
            onChange(String(current === null ? 1 : current + 1));
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
        </StepButton>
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
  disabled = false,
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
          disabled={disabled}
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
          disabled={disabled}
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
