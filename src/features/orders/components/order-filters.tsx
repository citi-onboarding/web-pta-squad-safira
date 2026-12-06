import { useEffect, useRef, useState } from "react";

import { Button } from "@/shared/components/ui/button";
import { SelectField } from "@/shared/components/ui/select-field";
import { TextField } from "@/shared/components/ui/text-field";
import { STATUS_LABELS } from "@/shared/lib/status-labels";

import {
  EVERY_SELLER,
  EVERY_STATUS,
  FILTER_BY_CLIENT,
  FILTER_BY_SELLER,
  FILTER_BY_STATUS,
  RELOAD_SELLERS,
  SELLER_NOT_IN_OPTIONS,
} from "../types/order-messages";
import { CLIENT_TERM_MAX_LENGTH, orderStatusSchema } from "../types/orders";
import type { OrderSeller, OrderStatus } from "../types/orders";

type SellerFilter = {
  value: string;
  sellers: readonly OrderSeller[];
  optionsLoaded: boolean;
  message?: string;
  onRetry?: () => void;
  onChange: (code: string) => void;
};

type OrderFiltersProps = {
  // The filters kept in the page address. When the term changes from outside
  // the field (the browser back button), the field follows it.
  busca: string;
  status: OrderStatus | null;
  sellerFilter?: SellerFilter;
  // Called after the person stops typing, with the field's text.
  onBuscaChange: (busca: string) => void;
  onStatusChange: (status: OrderStatus | null) => void;
  // Pause after the last key before searching.
  delayMs?: number;
};

type Field = {
  value: string;
  // A term typed and not searched yet.
  pending: boolean;
};

// "" is "Todos os status"; the others follow the order of the contract enum.
const STATUS_OPTIONS = [
  { value: "", label: EVERY_STATUS },
  ...orderStatusSchema.options.map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
  })),
];

export function OrderFilters({
  busca,
  status,
  sellerFilter,
  onBuscaChange,
  onStatusChange,
  delayMs = 300,
}: OrderFiltersProps) {
  const [field, setField] = useState<Field>({ value: busca, pending: false });

  // The address term changed. When it is not what the field holds (spaces
  // at the ends aside, since the address drops them), it came from outside
  // the field: follow it, unless the person typed something still waiting
  // for the pause, which is newer than the address.
  const [addressTerm, setAddressTerm] = useState(busca);
  if (busca !== addressTerm) {
    setAddressTerm(busca);
    if (!field.pending && busca.trim() !== field.value.trim()) {
      setField({ value: busca, pending: false });
    }
  }

  useEffect(() => {
    if (!field.pending) {
      return;
    }

    const timer = setTimeout(() => {
      onBuscaChange(field.value);
      setField((current) =>
        current.value === field.value
          ? { ...current, pending: false }
          : current,
      );
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [field, delayMs, onBuscaChange]);

  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap">
      <div className="md:w-80">
        <TextField
          type="search"
          label={FILTER_BY_CLIENT}
          placeholder="Nome, código ou CNPJ"
          value={field.value}
          autoComplete="off"
          maxLength={CLIENT_TERM_MAX_LENGTH}
          onChange={(event) => {
            setField({ value: event.target.value, pending: true });
          }}
        />
      </div>
      <SelectField
        label={FILTER_BY_STATUS}
        options={STATUS_OPTIONS}
        value={status ?? ""}
        className="md:w-64"
        onChange={(event) => {
          const chosen = orderStatusSchema.safeParse(event.target.value);
          onStatusChange(chosen.success ? chosen.data : null);
        }}
      />
      {sellerFilter && <SellerSelect {...sellerFilter} />}
    </div>
  );
}

function SellerSelect({
  value,
  sellers,
  optionsLoaded,
  message,
  onRetry,
  onChange,
}: SellerFilter) {
  const selectRef = useRef<HTMLSelectElement>(null);
  const options = [
    { value: "", label: EVERY_SELLER },
    ...sellers.map((seller) => ({
      value: seller.codigoVendedor,
      label: seller.nome ?? seller.codigoVendedor,
    })),
  ];
  if (value !== "" && !options.some((option) => option.value === value)) {
    options.push({
      value,
      label: optionsLoaded ? `${value} (${SELLER_NOT_IN_OPTIONS})` : value,
    });
  }

  return (
    <div className="md:w-64">
      <SelectField
        ref={selectRef}
        label={FILTER_BY_SELLER}
        options={options}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {message && (
        <p className="mt-1 text-caption text-muted" role="status">
          {message}
        </p>
      )}
      {onRetry && (
        <Button
          variant="text"
          className="min-h-11 text-caption"
          onClick={() => {
            selectRef.current?.focus();
            onRetry();
          }}
        >
          {RELOAD_SELLERS}
        </Button>
      )}
    </div>
  );
}
