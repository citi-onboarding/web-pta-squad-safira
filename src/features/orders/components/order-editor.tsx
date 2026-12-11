import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";

import { BackLink } from "@/shared/components/ui/back-link";
import { Banner } from "@/shared/components/ui/banner";
import { Button, ButtonLink } from "@/shared/components/ui/button";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { ExpiredContractBanner } from "@/shared/components/ui/expired-contract-banner";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { StatusChip } from "@/shared/components/ui/status-chip";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatTime } from "@/shared/lib/format-time";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";
import { PortfolioLabel } from "@/shared/components/ui/portfolio-label";

import { saveOrderItems } from "../api/save-order-items";
import { POLL_INTERVAL_MS, orderQueryOptions } from "../queries/orders-query";
import {
  useOrderSubmission,
  useSendFinished,
} from "../queries/use-order-submission";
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
  EXIT_NEEDS_VALID_QUANTITIES,
  LOADING_ORDER,
  LOAD_FAILED,
  ORDER_NOT_EDITABLE,
  ORDER_NOT_FOUND,
  SEND_LOCKED_AFTER_ERROR,
  SEND_NEEDS_CONTRACT_RENEWAL,
  SEND_NEEDS_CONTRACT_RENEWAL_SHORT,
  SEND_NEEDS_ITEMS,
  SEND_NEEDS_SAVE,
  SEND_NEEDS_VALID_QUANTITIES,
  SEND_WAITS_FOR_SAVE,
  SENDING,
  VIEW_ORDER,
  savedAtMessage,
} from "../types/order-messages";
import type { Order, ProductListItem } from "../types/orders";
import { contractWarningDate, isLockedBySubmission } from "../types/submission";
import { OrderItemsTable } from "./order-items-table";
import { OrderPhoneBar } from "./order-phone-bar";
import { OrderSummary } from "./order-summary";
import { ProductSearch } from "./product-search";
import { SubmissionPanel } from "./submission-panel";

type OrderEditorProps = {
  client: ApiClient;
  orderId: string;
  // Pause between reads of an order in ENVIANDO.
  pollIntervalMs?: number;
  // Pause after the last change before saving.
  saveDelayMs?: number;
  // Pause after the last keystroke before searching products.
  searchDelayMs?: number;
  // The portfolios the salesperson covers today (S3T18).
  coverages?: readonly ActiveSubstitution[];
};

function PageTitle({ children }: { children: string }) {
  return <h1 className="sr-only">{children}</h1>;
}

// Loads the order and shows the assembly screen, or why it cannot.
export function OrderEditor({
  client,
  orderId,
  pollIntervalMs = POLL_INTERVAL_MS,
  saveDelayMs = 500,
  searchDelayMs = 300,
  coverages = [],
}: OrderEditorProps) {
  const order = useQuery(orderQueryOptions(client, orderId, pollIntervalMs));
  const navigate = useNavigate();
  // The order reached the ERP: its page tells it. A retry answer and the
  // polled status change may both report it; the screen leaves once, and
  // not at all once the person has gone elsewhere while the send ran.
  const left = useRef(false);
  useLayoutEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);
  const goToOrder = useCallback(
    (notice: string) => {
      if (left.current) {
        return;
      }
      left.current = true;
      void navigate(`/pedidos/${orderId}`, { state: { notice } });
    },
    [navigate, orderId],
  );
  useSendFinished(order.data, goToOrder);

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

  if (
    !isEditable(order.data.status) &&
    !isLockedBySubmission(order.data.status)
  ) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle>{`Pedido #${String(order.data.numero)}`}</PageTitle>
        {backLink}
        <Banner tone="info">{ORDER_NOT_EDITABLE}</Banner>
        <ButtonLink
          variant="secondary"
          className="self-start"
          to={`/pedidos/${order.data.id}`}
        >
          {VIEW_ORDER}
        </ButtonLink>
      </div>
    );
  }

  return (
    <OrderAssembly
      key={order.data.id}
      client={client}
      order={order.data}
      pollIntervalMs={pollIntervalMs}
      onSent={goToOrder}
      saveDelayMs={saveDelayMs}
      searchDelayMs={searchDelayMs}
      backLink={backLink}
      coverages={coverages}
    />
  );
}

type OrderAssemblyProps = Omit<OrderEditorProps, "orderId"> & {
  // The order of the server's latest answer.
  order: Order;
  pollIntervalMs: number;
  onSent: (notice: string) => void;
  backLink: ReactNode;
  saveDelayMs: number;
  searchDelayMs: number;
  coverages: readonly ActiveSubstitution[];
};

function OrderAssembly({
  client,
  order,
  pollIntervalMs,
  onSent,
  saveDelayMs,
  searchDelayMs,
  backLink,
  coverages,
}: OrderAssemblyProps) {
  const submission = useOrderSubmission({ client, order, onSent });
  // While sending and after a send error the items stay as they were sent,
  // so nothing changes and nothing is saved (BACK-08).
  const sending = submission.sending || order.status === "ENVIANDO";
  const locked = submission.sending || isLockedBySubmission(order.status);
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
  // The number of the latest change the server has saved.
  const [savedChange, setSavedChange] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [saveError, setSaveError] = useState<SaveError | null>(null);
  const [exiting, setExiting] = useState(false);
  const [exitBlocked, setExitBlocked] = useState(false);
  const itemsRef = useRef<HTMLElement>(null);
  // Every change gets a number, so the screen knows what is saved.
  const changeNumber = useRef(0);
  // One save at a time, so the answers come back in order: a change made
  // while a save waits for its answer is queued, and a newer change takes
  // the place of the queued one.
  const inFlight = useRef<Promise<boolean> | null>(null);
  const queued = useRef<{
    snapshot: readonly EditableLine[];
    change: number;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { mutateAsync } = useMutation({
    mutationFn: (snapshot: readonly EditableLine[]) =>
      saveOrderItems(client, order.id, toItemLines(snapshot)),
  });

  const send = useCallback(
    async (snapshot: readonly EditableLine[], change: number) => {
      try {
        const saved = await mutateAsync(snapshot);
        // The status, the numbers, and the save time come from here.
        queryClient.setQueryData(queryKey, saved);
        setSavedChange(change);
        setSaveError(null);
        return true;
      } catch (error) {
        setSaveError(saveErrorFor(error, snapshot));
        return false;
      }
    },
    [mutateAsync, queryClient, queryKey],
  );

  // Resolves once this change, or a newer one, has an answer: true when the
  // last answer saved it.
  const save = useCallback(
    async (snapshot: readonly EditableLine[], change: number) => {
      queued.current = { snapshot, change };
      let saved = true;
      for (;;) {
        if (inFlight.current !== null) {
          saved = await inFlight.current;
          continue;
        }
        const next = queued.current;
        if (next === null) {
          return saved;
        }
        queued.current = null;
        const request = send(next.snapshot, next.change);
        inFlight.current = request;
        saved = await request;
        inFlight.current = null;
      }
    },
    [send],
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
    if (next.every((line) => isValidLineQuantity(line.quantidade))) {
      setExitBlocked(false);
    }
  }

  function add(product: ProductListItem, quantity: string) {
    // The items stay as they were sent (BACK-08); the results kept on screen
    // after an addition lock too, and nothing is added while locked.
    if (locked) {
      return "refused";
    }
    const outcome = addProduct(lines, product, quantity);
    setFeedback(outcome.feedback);
    if (outcome.result !== "refused") {
      change(outcome.lines);
    }
    return outcome.result;
  }

  async function exit() {
    // The server would refuse the list, and leaving would drop every change
    // not saved yet: the person stays and fixes the marked quantity first.
    if (!allValid) {
      setExitBlocked(true);
      const marked = Array.from(
        itemsRef.current?.querySelectorAll<HTMLInputElement>(
          'input[aria-invalid="true"]',
        ) ?? [],
      );
      // The table and the phone cards both exist; focus the one on screen.
      (
        marked.find(
          (input) =>
            typeof input.checkVisibility !== "function" ||
            input.checkVisibility(),
        ) ?? marked[0]
      )?.focus();
      return;
    }
    setExiting(true);
    clearTimeout(timer.current);
    const pending = changeNumber.current !== savedChange;
    const saved = !pending || (await save(lines, changeNumber.current));
    if (!saved) {
      setExiting(false);
      return;
    }
    void navigate("/pedidos");
  }

  // FRONT-05 sends the saved order: sending waits while the lines on screen
  // differ from the server's.
  const sendBlockedBy = sending
    ? SENDING
    : order.status === "ERRO_DE_ENVIO"
      ? SEND_LOCKED_AFTER_ERROR
      : order.cliente.contratoVencidoEm !== null
        ? SEND_NEEDS_CONTRACT_RENEWAL
        : lines.length === 0
          ? SEND_NEEDS_ITEMS
          : !allValid
            ? SEND_NEEDS_VALID_QUANTITIES
            : saveError
              ? SEND_NEEDS_SAVE
              : changes !== savedChange
                ? SEND_WAITS_FOR_SAVE
                : null;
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
        <PortfolioLabel
          coverages={coverages}
          codigoVendedor={order.vendedor.codigoVendedor}
        />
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

      <ExpiredContractBanner date={contractWarningDate(order)} />

      <SubmissionPanel
        client={client}
        order={order}
        submission={submission}
        pollIntervalMs={pollIntervalMs}
        onRemove={(codigoErp) => {
          change(lines.filter((line) => line.codigoErp !== codigoErp));
        }}
        removeDisabled={locked}
      />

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
              disabled={locked}
              onAdd={add}
              delayMs={searchDelayMs}
            />
            {feedback ? (
              <Banner tone={feedback.tone}>{feedback.text}</Banner>
            ) : null}
          </section>

          <OrderItemsTable
            ref={itemsRef}
            lines={lines}
            savedItems={savedItems}
            disabled={locked}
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

        {/* The header stays in place from tablet width up (h-16, DESIGN.md,
            "Application shell"): the summary stops 1rem below it, not under it. */}
        <div className="md:sticky md:top-20">
          <OrderSummary
            order={order}
            sendBlockedBy={sendBlockedBy}
            sending={sending}
            onSend={() => void submission.submit()}
            onExit={() => void exit()}
            exitDisabled={locked}
            exiting={exiting}
            exitBlockedBy={
              exitBlocked && !allValid ? EXIT_NEEDS_VALID_QUANTITIES : null
            }
          />
        </div>
      </div>

      <OrderPhoneBar
        order={order}
        canSend={sendBlockedBy === null}
        sending={sending}
        onSend={() => void submission.submit()}
        blockedReason={
          sendBlockedBy === SEND_NEEDS_CONTRACT_RENEWAL
            ? SEND_NEEDS_CONTRACT_RENEWAL_SHORT
            : null
        }
      />
    </div>
  );
}
