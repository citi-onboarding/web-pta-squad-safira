import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

import { BackLink } from "@/shared/components/ui/back-link";
import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { StatusChip } from "@/shared/components/ui/status-chip";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatTime } from "@/shared/lib/format-time";

import { saveOrderItems } from "../api/save-order-items";
import { orderQueryOptions } from "../queries/orders-query";
import {
  addProduct,
  isEditable,
  isValidLineQuantity,
  linesFromOrder,
  saveErrorFor,
  toItemLines,
} from "../types/order-lines";
import type { EditableLine, Feedback, SaveError } from "../types/order-lines";
import {
  LOADING_ORDER,
  LOAD_FAILED,
  ORDER_NOT_EDITABLE,
  ORDER_NOT_FOUND,
  SEND_NEEDS_ITEMS,
  SEND_NEEDS_VALID_QUANTITIES,
  savedAtMessage,
} from "../types/order-messages";
import type { Order, ProductListItem } from "../types/orders";
import { OrderItemsTable } from "./order-items-table";
import { OrderPhoneBar } from "./order-phone-bar";
import { OrderSummary } from "./order-summary";
import { ProductSearch } from "./product-search";

export type OrderRole = "VENDEDOR" | "GERENTE";

type OrderEditorProps = {
  client: ApiClient;
  orderId: string;
  role: OrderRole;
  // The hand-off to the submission flow, which FRONT-05 implements.
  onSend: (order: Order) => void;
  // Pause after the last change before saving.
  saveDelayMs?: number;
  // Pause after the last keystroke before searching products.
  searchDelayMs?: number;
};

function PageTitle({ children }: { children: string }) {
  return <h1 className="sr-only">{children}</h1>;
}

// Loads the order and shows the assembly screen, or why it cannot.
export function OrderEditor({
  client,
  orderId,
  role,
  onSend,
  saveDelayMs = 500,
  searchDelayMs = 300,
}: OrderEditorProps) {
  const order = useQuery(orderQueryOptions(client, orderId));

  if (order.isPending) {
    return <LoadingState label={LOADING_ORDER} />;
  }

  if (order.isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle>Novo pedido</PageTitle>
        <ErrorState
          message={LOAD_FAILED}
          onRetry={() => void order.refetch()}
        />
      </div>
    );
  }

  if (order.data === null) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle>Novo pedido</PageTitle>
        <BackLink to="/clientes" label="Clientes" />
        <EmptyState message={ORDER_NOT_FOUND} />
      </div>
    );
  }

  const backLink = (
    <BackLink
      to={`/clientes/${order.data.cliente.id}`}
      label={order.data.cliente.razaoSocial}
    />
  );

  if (!isEditable(order.data.status)) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle>{`Pedido #${String(order.data.numero)}`}</PageTitle>
        {backLink}
        <Banner tone="info">{ORDER_NOT_EDITABLE}</Banner>
      </div>
    );
  }

  return (
    <OrderAssembly
      key={order.data.id}
      client={client}
      order={order.data}
      role={role}
      onSend={onSend}
      saveDelayMs={saveDelayMs}
      searchDelayMs={searchDelayMs}
      backLink={backLink}
    />
  );
}

type OrderAssemblyProps = Omit<OrderEditorProps, "orderId"> & {
  // The order of the server's latest answer.
  order: Order;
  backLink: ReactNode;
  saveDelayMs: number;
  searchDelayMs: number;
};

function OrderAssembly({
  client,
  order,
  role,
  onSend,
  saveDelayMs,
  searchDelayMs,
  backLink,
}: OrderAssemblyProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const addProductTitleId = useId();
  // A stable key: `save` depends on it and the saving effect depends on
  // `save`, so a new array on each render would save again after every answer.
  const queryKey = useMemo(
    () => orderQueryOptions(client, order.id).queryKey,
    [client, order.id],
  );
  const [lines, setLines] = useState<EditableLine[]>(() =>
    linesFromOrder(order),
  );
  const [changes, setChanges] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  const [exiting, setExiting] = useState(false);
  // Every change gets a number; the save of the latest one wins.
  const changeNumber = useRef(0);
  const savedChange = useRef(0);
  const latestRequest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { mutateAsync } = useMutation({
    mutationFn: (snapshot: readonly EditableLine[]) =>
      saveOrderItems(client, order.id, toItemLines(snapshot)),
  });

  const save = useCallback(
    async (snapshot: readonly EditableLine[], change: number) => {
      const request = ++latestRequest.current;
      try {
        const saved = await mutateAsync(snapshot);
        if (request === latestRequest.current) {
          // The status, the numbers, and the save time come from here.
          queryClient.setQueryData(queryKey, saved);
          savedChange.current = change;
          setSaveError(null);
        }
        return true;
      } catch (error) {
        if (request === latestRequest.current) {
          setSaveError(saveErrorFor(error, snapshot));
        }
        return false;
      }
    },
    [mutateAsync, queryClient, queryKey],
  );

  const allValid = lines.every((line) => isValidLineQuantity(line.quantidade));

  useEffect(() => {
    // The server would refuse a list with an invalid quantity, so it waits.
    if (changes === 0 || !allValid) {
      return;
    }
    const change = changeNumber.current;
    const snapshot = lines;
    timer.current = setTimeout(() => {
      void save(snapshot, change);
    }, saveDelayMs);

    return () => {
      clearTimeout(timer.current);
    };
  }, [changes, allValid, lines, save, saveDelayMs]);

  function change(next: EditableLine[]) {
    changeNumber.current += 1;
    setLines(next);
    setChanges((count) => count + 1);
  }

  function add(product: ProductListItem, quantity: string) {
    const outcome = addProduct(lines, product, quantity);
    setFeedback(outcome.feedback);
    if (outcome.result !== "refused") {
      change(outcome.lines);
    }
    return outcome.result;
  }

  async function exit() {
    setExiting(true);
    clearTimeout(timer.current);
    const pending = changeNumber.current !== savedChange.current;
    const saved =
      !pending || !allValid || (await save(lines, changeNumber.current));
    if (!saved) {
      setExiting(false);
      return;
    }
    // The sales manager has no order list until FRONT-17.
    void navigate(
      role === "GERENTE" ? `/clientes/${order.cliente.id}` : "/pedidos",
    );
  }

  const sendBlockedBy =
    lines.length === 0
      ? SEND_NEEDS_ITEMS
      : allValid
        ? null
        : SEND_NEEDS_VALID_QUANTITIES;
  const savedItems = new Map(order.itens.map((item) => [item.produtoId, item]));
  const title = `Novo pedido · ${order.cliente.razaoSocial}`;

  return (
    <div className="flex flex-col gap-6 pb-24 md:pb-0">
      {backLink}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="grow text-title-2 font-bold">{title}</h1>
        <span data-testid="order-status">
          <StatusChip status={order.status} />
        </span>
        <p className="text-caption text-muted">
          {savedAtMessage(
            order.numero,
            formatTime(parseAbsolute(order.atualizadoEm)),
          )}
        </p>
      </header>

      {saveError ? (
        <Banner tone="error">
          <span className="flex flex-wrap items-center gap-3">
            <span>{saveError.text}</span>
            {saveError.canRetry ? (
              <Button
                variant="secondary"
                onClick={() => {
                  void save(lines, changeNumber.current);
                }}
              >
                Tentar de novo
              </Button>
            ) : null}
          </span>
        </Banner>
      ) : null}

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_20rem] md:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <section
            aria-labelledby={addProductTitleId}
            className="flex flex-col gap-3"
          >
            <h2 id={addProductTitleId} className="text-title-3 font-semibold">
              Adicionar produto
            </h2>
            <ProductSearch
              client={client}
              onAdd={add}
              delayMs={searchDelayMs}
            />
            {feedback ? (
              <Banner tone={feedback.tone}>{feedback.text}</Banner>
            ) : null}
          </section>

          <OrderItemsTable
            lines={lines}
            savedItems={savedItems}
            onQuantityChange={(produtoId, quantity) => {
              change(
                lines.map((line) =>
                  line.produtoId === produtoId
                    ? { ...line, quantidade: quantity }
                    : line,
                ),
              );
            }}
            onRemove={(produtoId) => {
              change(lines.filter((line) => line.produtoId !== produtoId));
            }}
          />
        </div>

        <div className="md:sticky md:top-4">
          <OrderSummary
            order={order}
            sendBlockedBy={sendBlockedBy}
            onSend={() => {
              onSend(order);
            }}
            onExit={() => void exit()}
            exiting={exiting}
          />
        </div>
      </div>

      <OrderPhoneBar
        order={order}
        canSend={sendBlockedBy === null}
        onSend={() => {
          onSend(order);
        }}
      />
    </div>
  );
}
