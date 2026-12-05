import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/shared/components/ui/button";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { ErrorState } from "@/shared/components/ui/error-state";
import { Input } from "@/shared/components/ui/input";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatMoney } from "@/shared/lib/format-money";

import { productSearchQueryOptions } from "../queries/orders-query";
import {
  NO_ACTIVE_PRODUCT,
  SEARCH_FAILED,
  SEARCH_PRODUCTS,
  refineSearchMessage,
} from "../types/order-messages";
import type { ProductListItem } from "../types/orders";

// The prototype lists at most 8 products; the API answers up to 20. The
// search is an autocomplete, so it does not page: when the API finds more,
// it asks the person to refine the term.
const MAX_RESULTS = 8;

type ProductSearchProps = {
  client: ApiClient;
  // Adds the product with the quantity as typed; "added" clears the search.
  onAdd: (
    product: ProductListItem,
    quantity: string,
  ) => "added" | "summed" | "refused";
  // Pause after the last keystroke before searching.
  delayMs?: number;
  // While sending and after a send error nothing can be added.
  disabled?: boolean;
};

export function ProductSearch({
  client,
  onAdd,
  delayMs = 300,
  disabled = false,
}: ProductSearchProps) {
  const [value, setValue] = useState("");
  const [busca, setBusca] = useState("");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const typed = useRef(false);
  const search = useQuery(productSearchQueryOptions(client, busca));

  useEffect(() => {
    if (!typed.current) {
      return;
    }
    const timer = setTimeout(() => {
      setBusca(value.trim());
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs]);

  const quantityOf = (product: ProductListItem) =>
    quantities[product.id] ?? "1";

  function add(product: ProductListItem) {
    const result = onAdd(product, quantityOf(product));
    if (result === "added") {
      setValue("");
      setBusca("");
      setQuantities({});
    }
  }

  const columns: DataTableColumn<ProductListItem>[] = [
    { key: "codigo", header: "Código", cell: (row) => row.codigoErp },
    { key: "produto", header: "Produto", cell: (row) => row.descricao },
    { key: "un", header: "Un", cell: (row) => row.unidade },
    {
      key: "preco",
      header: "Preço",
      align: "end",
      cell: (row) => formatMoney(row.precoTabelaCentavos),
    },
    {
      key: "quantidade",
      header: "Quantidade",
      align: "end",
      cell: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Input
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            aria-label={`Quantidade de ${row.descricao}`}
            value={quantityOf(row)}
            onChange={(event) => {
              setQuantities((current) => ({
                ...current,
                [row.id]: event.target.value,
              }));
            }}
            className="w-20 text-right tabular-nums"
          />
          <Button
            variant="secondary"
            aria-label={`Adicionar ${row.descricao}`}
            onClick={() => {
              add(row);
            }}
          >
            Adicionar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-3">
      <TextField
        type="search"
        label={SEARCH_PRODUCTS}
        placeholder={SEARCH_PRODUCTS}
        value={value}
        disabled={disabled}
        autoComplete="off"
        onChange={(event) => {
          typed.current = true;
          setValue(event.target.value);
        }}
      />
      {busca === "" ? null : search.isPending ? (
        <LoadingState className="min-h-16" />
      ) : search.isError ? (
        <ErrorState
          message={SEARCH_FAILED}
          onRetry={() => void search.refetch()}
        />
      ) : search.data.itens.length === 0 ? (
        <p className="text-body text-muted">{NO_ACTIVE_PRODUCT}</p>
      ) : (
        <SearchResults
          rows={search.data.itens.slice(0, MAX_RESULTS)}
          total={search.data.total}
          columns={columns}
        />
      )}
    </div>
  );
}

function SearchResults({
  rows,
  total,
  columns,
}: {
  rows: ProductListItem[];
  // How many active products match the term, on every page.
  total: number;
  columns: DataTableColumn<ProductListItem>[];
}) {
  return (
    <>
      <DataTable
        caption="Produtos encontrados"
        columns={columns}
        rows={rows}
        getRowKey={(row) => row.id}
      />
      {total > rows.length ? (
        <p className="text-caption text-muted">
          {refineSearchMessage(rows.length, total)}
        </p>
      ) : null}
    </>
  );
}
