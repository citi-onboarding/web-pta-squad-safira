import { useQuery } from "@tanstack/react-query";
import { Fragment, useId, useMemo, useRef, useState } from "react";
import type { Ref } from "react";
import { flushSync } from "react-dom";

import { Button, ButtonLink } from "@/shared/components/ui/button";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { formatMoney } from "@/shared/lib/format-money";
import { productCatalogQueryOptions } from "@/shared/lib/product-catalog";
import { createProductSearch } from "@/shared/lib/product-search";

import {
  isPending,
  itemKey,
  orderAlerts,
  parseQuantity,
  pendingCount,
  priceDifference,
  productOf,
} from "../lib/order-review";
import type {
  ChosenProduct,
  ItemReview,
  ItemReviews,
} from "../lib/order-review";
import { sameUnit } from "../lib/units";
import {
  INVALID_QUANTITY,
  ITEM_REMOVED,
  ITEM_STATUS_NAMES,
  ITEMS_NOT_READ,
  NO_CATALOG_ITEM,
  NO_MATCH,
  quantityNeedsReview,
  rollConversion,
} from "../types/triage-messages";
import type { TriageOrder, TriageOrderItem } from "../types/triage";
import { AlertBanners } from "./alert-banners";

const ITEM_ROW_ALERTS = new Set(["PRECO_DIFERENTE_DO_ERP", "PRODUTO_INATIVO"]);

type OrderAlert = TriageOrder["alertas"][number];

// As many product matches as the order screen's autocomplete.
const MAX_MATCHES = 8;

type OrderDraftItemsProps = {
  client: ApiClient;
  order: TriageOrder | null;
  // Only a triage awaiting confirmation is reviewed.
  editable: boolean;
  reviews: ItemReviews;
  // Keyed by the item's document lines (`itemKey`).
  onReview: (key: string, review: ItemReview | undefined) => void;
  manualOrderHref: string;
};

// The items the agent read, for the person to resolve before the order is
// built. No quantity is presumed (US-019, RN-06).
export function OrderDraftItems({
  client,
  order,
  editable,
  reviews,
  onReview,
  manualOrderHref,
}: OrderDraftItemsProps) {
  if (order === null || !order.temItemNoCatalogo) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-body">
          {order === null ? ITEMS_NOT_READ : NO_CATALOG_ITEM}
        </p>
        <ButtonLink to={manualOrderHref} variant="secondary">
          Montar pedido manualmente
        </ButtonLink>
      </div>
    );
  }

  // Removed items leave the count, as in the prototype.
  const count = order.itens.filter(
    (item) => reviews[itemKey(item, order.itens)]?.kind !== "removed",
  ).length;
  const pending = pendingCount(order.itens, reviews);
  // The total-above-limit alert follows the review (orderAlerts).
  const alerts = orderAlerts(order, reviews);
  const positions = new Set(order.itens.map((item) => item.posicao));
  const belongsToRow = (alert: OrderAlert) =>
    ITEM_ROW_ALERTS.has(alert.categoria) &&
    alert.posicao !== null &&
    positions.has(alert.posicao);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-body font-semibold">
        {`Itens lidos · ${String(count)} ${count === 1 ? "item" : "itens"} · ${pending === 0 ? "todos conferidos" : `${String(pending)} para revisar`}`}
      </p>
      <AlertBanners alerts={alerts.filter((alert) => !belongsToRow(alert))} />
      <table className="w-full border-collapse text-body">
        <caption className="sr-only">Itens lidos</caption>
        <thead className="max-md:sr-only">
          <tr className="border-b text-left text-caption text-muted">
            <th scope="col" className="py-2 pr-3 font-semibold">
              Trecho do PDF
            </th>
            <th scope="col" className="py-2 pr-3 font-semibold">
              Produto do catálogo
            </th>
            <th scope="col" className="py-2 text-right font-semibold">
              Qtd
            </th>
          </tr>
        </thead>
        <tbody>
          {order.itens.map((item) => {
            const key = itemKey(item, order.itens);
            return (
              <ItemRows
                key={key}
                client={client}
                item={item}
                alerts={alerts.filter(
                  (alert) =>
                    belongsToRow(alert) && alert.posicao === item.posicao,
                )}
                editable={editable}
                review={reviews[key]}
                onReview={(review) => {
                  onReview(key, review);
                }}
              />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PriceComparison({
  item,
  product,
}: {
  item: TriageOrderItem;
  product: ChosenProduct;
}) {
  const price = item.precoNoDocumentoCentavos;
  const unit = item.unidadeNoDocumento;
  const difference = priceDifference(item, product);
  const otherUnit =
    unit !== null && !sameUnit(unit, product.unidade) ? ` por ${unit}` : "";

  return (
    <span className="flex flex-col text-caption text-muted tabular-nums">
      <span>
        {`Preço no PDF: ${price === null ? "—" : `${formatMoney(price)}${otherUnit}`}`}
      </span>
      <span>{`Preço no ERP: ${formatMoney(product.precoTabelaCentavos)}`}</span>
      {difference === null ? null : (
        <span className="font-semibold text-foreground">
          {difference === 0
            ? "Mesmo preço"
            : `${formatMoney(Math.abs(difference))} a ${difference > 0 ? "mais" : "menos"} no PDF`}
        </span>
      )}
    </span>
  );
}

type ItemRowsProps = {
  client: ApiClient;
  item: TriageOrderItem;
  alerts: readonly OrderAlert[];
  editable: boolean;
  review: ItemReview | undefined;
  onReview: (review: ItemReview | undefined) => void;
};

function ItemRows({
  client,
  item,
  alerts,
  editable,
  review,
  onReview,
}: ItemRowsProps) {
  const name = item.trechos[0];
  const removed = review?.kind === "removed";
  const resolved = !isPending(item, review);
  const product = productOf(item, review);
  const shownQuantity =
    review?.kind === "quantity" || review?.kind === "product"
      ? parseQuantity(review.quantidade)
      : item.quantidade;
  const status = resolved && !removed ? "CONFERIDO" : item.situacao;
  // An unmatched item may come with an inactive product, until another one
  // is chosen.
  const inactive = review?.kind !== "product" && item.produto?.ativo === false;
  const asksSomething = item.situacao !== "CONFERIDO";

  return (
    <Fragment>
      <tr className="border-t align-top max-md:flex max-md:flex-col max-md:gap-1 max-md:py-2">
        <td className="py-2 pr-3 max-md:py-0">
          {item.trechos.map((trecho, index) => (
            <span
              key={`${String(index)}-${trecho}`}
              className="block break-words"
            >
              {trecho}
            </span>
          ))}
        </td>
        <td className="py-2 pr-3 max-md:py-0">
          <span className="flex flex-col items-start gap-1">
            <span className="break-words">
              {product
                ? `${product.codigoErp} · ${product.descricao}${inactive ? " (inativo)" : ""}`
                : "—"}
            </span>
            {product ? <PriceComparison item={item} product={product} /> : null}
            {removed ? null : (
              <StatusChip status={status} label={ITEM_STATUS_NAMES[status]} />
            )}
          </span>
        </td>
        <td className="py-2 text-right whitespace-nowrap tabular-nums max-md:py-0 max-md:text-left">
          {shownQuantity !== null && product !== null && !removed
            ? `${String(shownQuantity)} ${product.unidade}`
            : "—"}
        </td>
      </tr>
      {alerts.length > 0 ? (
        <tr className="max-md:block">
          <td colSpan={3} className="pb-3 max-md:block">
            <div className="flex flex-col gap-2">
              <AlertBanners alerts={alerts} />
            </div>
          </td>
        </tr>
      ) : null}
      {asksSomething && editable ? (
        <tr>
          <td colSpan={3} className="pb-3 max-md:block">
            <ItemReviewControls
              client={client}
              item={item}
              name={name}
              review={review}
              onReview={onReview}
            />
          </td>
        </tr>
      ) : null}
      {removed && !editable ? (
        <tr>
          <td colSpan={3} className="pb-3 text-caption text-muted">
            {ITEM_REMOVED}
          </td>
        </tr>
      ) : null}
    </Fragment>
  );
}

type ItemReviewControlsProps = {
  client: ApiClient;
  item: TriageOrderItem;
  name: string;
  review: ItemReview | undefined;
  onReview: (review: ItemReview | undefined) => void;
};

function ItemReviewControls({
  client,
  item,
  name,
  review,
  onReview,
}: ItemReviewControlsProps) {
  // A unit mismatch on an inactive product takes another product instead,
  // like an unmatched item (RN-04).
  if (
    item.situacao === "REVISAR_UNIDADE" &&
    item.produto !== null &&
    item.produto.ativo
  ) {
    const unit = item.produto.unidade;
    return (
      <div className="flex flex-col gap-2 rounded-tile bg-highlight/40 px-3 py-2">
        <p>
          {sameUnit(item.unidadeNoDocumento, unit)
            ? quantityNeedsReview(unit)
            : `Unidade não bate: o PDF pede em ${item.unidadeNoDocumento ?? "outra unidade"}, o produto é vendido em ${unit}. Informe a quantidade em ${unit}.`}
        </p>
        {item.conversaoRolos ? (
          <p className="font-semibold">{rollConversion(item.conversaoRolos)}</p>
        ) : null}
        <QuantityField
          name={name}
          value={review?.kind === "quantity" ? review.quantidade : ""}
          onChange={(quantidade) => {
            onReview({ kind: "quantity", quantidade });
          }}
        />
      </div>
    );
  }

  if (item.situacao === "CONFIRMAR_SOMA") {
    return (
      <MergedSumReview
        item={item}
        name={name}
        review={review}
        onReview={onReview}
      />
    );
  }

  if (review?.kind === "removed") {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-tile bg-highlight/40 px-3 py-2">
        <p>{ITEM_REMOVED}</p>
        <Button
          variant="text"
          onClick={() => {
            onReview(undefined);
          }}
        >
          Desfazer
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-tile bg-highlight/40 px-3 py-2">
      <p>{NO_MATCH}</p>
      {review?.kind === "product" ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-semibold">
              {`${review.produto.codigoErp} · ${review.produto.descricao}`}
            </p>
            <Button
              variant="text"
              onClick={() => {
                onReview(undefined);
              }}
            >
              Trocar produto
            </Button>
          </div>
          <QuantityField
            name={name}
            value={review.quantidade}
            onChange={(quantidade) => {
              onReview({ ...review, quantidade });
            }}
          />
        </>
      ) : (
        <ProductChoice
          client={client}
          name={name}
          onChoose={(produto) => {
            onReview({ kind: "product", produto, quantidade: "" });
          }}
        />
      )}
      <Button
        variant="text"
        className="self-start"
        aria-label={`Remover ${name}`}
        onClick={() => {
          onReview({ kind: "removed" });
        }}
      >
        Remover
      </Button>
    </div>
  );
}

function MergedSumReview({
  item,
  name,
  review,
  onReview,
}: Omit<ItemReviewControlsProps, "client">) {
  const adjusting = review?.kind === "quantity";
  const confirmed = review?.kind === "sum";
  const fieldRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-2 rounded-tile bg-highlight/40 px-3 py-2">
      <div className="flex flex-wrap items-center gap-3">
        <p>
          {confirmed
            ? `Soma confirmada: ${String(item.quantidade)} ${item.produto?.unidade ?? ""}`
            : `O mesmo produto aparece em ${String(item.trechos.length)} linhas.`}
        </p>
        {confirmed || adjusting ? (
          <Button
            variant="text"
            onClick={() => {
              onReview(undefined);
            }}
          >
            Desfazer
          </Button>
        ) : (
          <Button
            variant="secondary"
            onClick={() => {
              onReview({ kind: "sum" });
            }}
          >
            Confirmo a soma
          </Button>
        )}
        {adjusting ? null : (
          <Button
            variant="secondary"
            onClick={() => {
              // This button leaves the page: the field must exist to take
              // the focus.
              flushSync(() => {
                onReview({
                  kind: "quantity",
                  quantidade: String(item.quantidade ?? ""),
                });
              });
              fieldRef.current?.focus();
            }}
          >
            Ajustar quantidade
          </Button>
        )}
      </div>
      {adjusting ? (
        <QuantityField
          inputRef={fieldRef}
          name={name}
          value={review.quantidade}
          onChange={(quantidade) => {
            onReview({ kind: "quantity", quantidade });
          }}
        />
      ) : null}
    </div>
  );
}

function QuantityField({
  inputRef,
  name,
  value,
  onChange,
}: {
  inputRef?: Ref<HTMLInputElement>;
  name: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const invalid = value.trim() !== "" && parseQuantity(value) === null;
  return (
    <div className="max-w-xs">
      <TextField
        ref={inputRef}
        label={`Quantidade de ${name}`}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        error={invalid ? INVALID_QUANTITY : undefined}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
    </div>
  );
}

function ProductChoice({
  client,
  name,
  onChoose,
}: {
  client: ApiClient;
  name: string;
  onChoose: (product: ChosenProduct) => void;
}) {
  const [term, setTerm] = useState("");
  const catalog = useQuery(productCatalogQueryOptions(client));
  const search = useMemo(
    () => createProductSearch(catalog.data ?? []),
    [catalog.data],
  );
  const matches = useMemo(
    () => (term.trim() === "" ? [] : search(term)),
    [search, term],
  );
  const listId = useId();

  return (
    <div className="flex max-w-xl flex-col gap-2">
      <TextField
        type="search"
        label={`Produto de ${name}`}
        placeholder="Código ou descrição"
        autoComplete="off"
        aria-controls={listId}
        value={term}
        onChange={(event) => {
          setTerm(event.target.value);
        }}
      />
      {term.trim() === "" ? null : catalog.isPending ? (
        <p role="status" className="text-caption text-muted">
          Carregando produtos…
        </p>
      ) : catalog.isError ? (
        <p role="alert" className="text-caption text-danger">
          Não foi possível carregar os produtos.
        </p>
      ) : matches.length === 0 ? (
        <p role="status" className="text-caption text-muted">
          Nenhum produto encontrado.
        </p>
      ) : (
        <ul
          id={listId}
          aria-label={`Produtos para ${name}`}
          className="flex flex-col divide-y divide-border rounded-tile border bg-surface"
        >
          {matches.slice(0, MAX_MATCHES).map((product) => (
            <li key={product.id}>
              <Button
                variant="text"
                className="min-h-11 w-full justify-start px-3 text-left whitespace-normal no-underline"
                onClick={() => {
                  onChoose({
                    id: product.id,
                    codigoErp: product.codigoErp,
                    descricao: product.descricao,
                    unidade: product.unidade,
                    precoTabelaCentavos: product.precoTabelaCentavos,
                  });
                  setTerm("");
                }}
              >
                {`${product.codigoErp} · ${product.descricao}`}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
