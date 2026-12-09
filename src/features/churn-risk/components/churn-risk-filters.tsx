import { useId } from "react";

import { SelectField } from "@/shared/components/ui/select-field";

import {
  EVERY_SEGMENT,
  EVERY_SELLER,
  FILTER_BY_SEGMENT,
  FILTER_BY_SELLER,
  LATE_ONLY,
  missingSeller,
} from "../types/churn-risk-messages";
import type {
  ChurnRiskListFilters,
  ChurnRiskSeller,
} from "../types/churn-risk";

type ChurnRiskFiltersProps = {
  filters: ChurnRiskListFilters;
  // "Só com contato atrasado", applied in the browser.
  lateOnly: boolean;
  // The choices the API returns, computed before the filters.
  sellers: readonly ChurnRiskSeller[];
  segments: readonly string[];
  // The salesperson filter, for the roles that see every portfolio.
  showSeller: boolean;
  onChange: (filters: ChurnRiskListFilters, lateOnly: boolean) => void;
};

function withMissing(
  options: { value: string; label: string }[],
  value: string | undefined,
  label: (value: string) => string,
) {
  // A value from the address that is not among the choices stays selected,
  // so a shared link keeps its filter.
  return value && !options.some((option) => option.value === value)
    ? [...options, { value, label: label(value) }]
    : options;
}

export function ChurnRiskFilters({
  filters,
  lateOnly,
  sellers,
  segments,
  showSeller,
  onChange,
}: ChurnRiskFiltersProps) {
  const lateOnlyId = useId();
  const sellerOptions = withMissing(
    sellers.map((seller) => ({
      value: seller.codigoVendedor,
      label: seller.nome ?? seller.codigoVendedor,
    })),
    filters.vendedor,
    missingSeller,
  );
  const segmentOptions = withMissing(
    segments.map((segment) => ({ value: segment, label: segment })),
    filters.segmento,
    (segment) => segment,
  );

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
      {showSeller ? (
        <SelectField
          label={FILTER_BY_SELLER}
          options={[{ value: "", label: EVERY_SELLER }, ...sellerOptions]}
          value={filters.vendedor ?? ""}
          onChange={(event) => {
            onChange(
              { ...filters, vendedor: event.target.value || undefined },
              lateOnly,
            );
          }}
          className="sm:w-64"
        />
      ) : null}
      <SelectField
        label={FILTER_BY_SEGMENT}
        options={[{ value: "", label: EVERY_SEGMENT }, ...segmentOptions]}
        value={filters.segmento ?? ""}
        onChange={(event) => {
          onChange(
            { ...filters, segmento: event.target.value || undefined },
            lateOnly,
          );
        }}
        className="sm:w-64"
      />
      <div className="flex min-h-11 items-center gap-2">
        <input
          id={lateOnlyId}
          type="checkbox"
          checked={lateOnly}
          onChange={(event) => {
            onChange(filters, event.target.checked);
          }}
          className="size-5 cursor-pointer accent-primary"
        />
        <label
          htmlFor={lateOnlyId}
          className="cursor-pointer text-body text-foreground"
        >
          {LATE_ONLY}
        </label>
      </div>
    </div>
  );
}
