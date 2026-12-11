import {
  Bell,
  CalendarCheck,
  CalendarX,
  Check,
  CircleCheck,
  CircleMinus,
  Clock,
  Info,
  Lock,
  PencilLine,
  Ruler,
  SearchX,
  Sigma,
  TriangleAlert,
  X,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/cn";
import type { ContractNoticeStatus } from "@/shared/lib/contract-list";
import { STATUS_LABELS } from "@/shared/lib/status-labels";

export type ClientStatus = "ATIVO" | "BLOQUEADO" | "INATIVO";

export type OrderStatus =
  | "RASCUNHO"
  | "ENVIANDO"
  | "ENVIADO_AO_ERP"
  | "ERRO_DE_ENVIO"
  | "BLOQUEADO_POR_CREDITO"
  | "AGUARDANDO_FINANCEIRO"
  | "APROVADO"
  | "RECUSADO";

export type ChipStatus = ClientStatus | OrderStatus;

// The result of an ERP synchronization cycle (FRONT-11). The server writes
// its text, so the chip takes it as `label`.
export type SyncResultStatus = "SUCESSO" | "PARCIAL" | "FALHA" | "EM_ANDAMENTO";

type Appearance = "outline" | "filled" | "tinted" | "dashed" | "error";

// Red is only for errors; the other statuses are told apart by fill,
// outline and icon (DESIGN.md, "Status chip").
const CHIPS: Record<
  ChipStatus,
  { text: string; icon: LucideIcon; appearance: Appearance }
> = {
  ATIVO: { text: STATUS_LABELS.ATIVO, icon: Check, appearance: "outline" },
  BLOQUEADO: {
    text: STATUS_LABELS.BLOQUEADO,
    icon: Lock,
    appearance: "tinted",
  },
  INATIVO: {
    text: STATUS_LABELS.INATIVO,
    icon: CircleMinus,
    appearance: "dashed",
  },
  RASCUNHO: {
    text: STATUS_LABELS.RASCUNHO,
    icon: PencilLine,
    appearance: "dashed",
  },
  ENVIANDO: {
    text: STATUS_LABELS.ENVIANDO,
    icon: PencilLine,
    appearance: "dashed",
  },
  ENVIADO_AO_ERP: {
    text: STATUS_LABELS.ENVIADO_AO_ERP,
    icon: Check,
    appearance: "filled",
  },
  APROVADO: { text: STATUS_LABELS.APROVADO, icon: Check, appearance: "filled" },
  AGUARDANDO_FINANCEIRO: {
    text: STATUS_LABELS.AGUARDANDO_FINANCEIRO,
    icon: Clock,
    appearance: "outline",
  },
  BLOQUEADO_POR_CREDITO: {
    text: STATUS_LABELS.BLOQUEADO_POR_CREDITO,
    icon: TriangleAlert,
    appearance: "tinted",
  },
  ERRO_DE_ENVIO: {
    text: STATUS_LABELS.ERRO_DE_ENVIO,
    icon: X,
    appearance: "error",
  },
  RECUSADO: { text: STATUS_LABELS.RECUSADO, icon: X, appearance: "error" },
};

// The contract statuses take their text from the screen (Avisar carries its
// date) and are always blue: none of them is an error (DESIGN.md, "Status
// chip").
const CONTRACT_CHIPS: Record<
  ContractNoticeStatus,
  { icon: LucideIcon; appearance: Exclude<Appearance, "error"> }
> = {
  EM_DIA: { icon: CalendarCheck, appearance: "outline" },
  AVISAR: { icon: Bell, appearance: "tinted" },
  PRAZO_DE_AVISO_VENCIDO: { icon: TriangleAlert, appearance: "filled" },
  VENCIDO: { icon: CalendarX, appearance: "dashed" },
};

// Positive, attention, error, and informative, like the order statuses with
// the same meaning. The only list of result codes in the portal.
const SYNC_RESULT_CHIPS: Record<
  SyncResultStatus,
  { icon: LucideIcon; appearance: Appearance }
> = {
  SUCESSO: { icon: Check, appearance: "filled" },
  PARCIAL: { icon: TriangleAlert, appearance: "tinted" },
  FALHA: { icon: X, appearance: "error" },
  EM_ANDAMENTO: { icon: Clock, appearance: "outline" },
};

// The review status of an item the triage read from a document (FRONT-08).
// None is an error: each one asks the person for something, or nothing.
export type ItemReviewStatus =
  "CONFERIDO" | "REVISAR_UNIDADE" | "CONFIRMAR_SOMA" | "SEM_CORRESPONDENCIA";

const ITEM_REVIEW_CHIPS: Record<
  ItemReviewStatus,
  { icon: LucideIcon; appearance: Exclude<Appearance, "error"> }
> = {
  CONFERIDO: { icon: CircleCheck, appearance: "filled" },
  REVISAR_UNIDADE: { icon: Ruler, appearance: "tinted" },
  CONFIRMAR_SOMA: { icon: Sigma, appearance: "outline" },
  SEM_CORRESPONDENCIA: { icon: SearchX, appearance: "dashed" },
};

// Every status that takes its text from the screen, by code.
const LABELLED_CHIPS: Record<
  string,
  { icon: LucideIcon; appearance: Appearance }
> = {
  ...CONTRACT_CHIPS,
  ...SYNC_RESULT_CHIPS,
  ...ITEM_REVIEW_CHIPS,
  // A waiting order with the time it waits (E03 notices).
  AGUARDANDO_FINANCEIRO: CHIPS.AGUARDANDO_FINANCEIRO,
};

const UNKNOWN_SYNC_RESULT_CHIP: { icon: LucideIcon; appearance: Appearance } = {
  icon: Info,
  appearance: "outline",
};

const APPEARANCE_CLASSES: Record<Appearance, string> = {
  outline: "border-foreground text-foreground",
  filled: "border-foreground bg-foreground text-background",
  tinted: "border-highlight bg-highlight text-highlight-fg",
  dashed: "border-dashed border-muted text-foreground",
  error: "border-danger bg-danger-surface text-danger",
};

type StatusChipProps = (
  | { status: ChipStatus; label?: undefined }
  // A contract notice status, whose text the screen writes (Avisar carries
  // its date), a sync result code, or an item review status; a code the
  // portal does not know shows as informative.
  | { status: string; label: string }
) & {
  className?: string;
};

// A portal status names itself; the others show the text they are given.
function chipFor(props: StatusChipProps) {
  if (props.label === undefined) {
    return CHIPS[props.status];
  }
  const chip = Object.hasOwn(LABELLED_CHIPS, props.status)
    ? LABELLED_CHIPS[props.status]
    : UNKNOWN_SYNC_RESULT_CHIP;
  return { ...chip, text: props.label };
}

export function StatusChip(props: StatusChipProps) {
  const { text, icon: Icon, appearance } = chipFor(props);
  // A given text can be long, so it wraps instead of overflowing.
  const wraps = props.label !== undefined;

  return (
    <span
      data-appearance={appearance}
      className={cn(
        "inline-flex items-center gap-1 rounded-tile border px-2 text-caption font-semibold",
        wraps ? "min-h-6 py-0.5" : "h-6 whitespace-nowrap",
        APPEARANCE_CLASSES[appearance],
        props.className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {wraps ? <span className="min-w-0 break-words">{text}</span> : text}
    </span>
  );
}
