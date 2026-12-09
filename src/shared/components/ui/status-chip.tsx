import {
  Bell,
  CalendarCheck,
  CalendarX,
  Check,
  CircleMinus,
  Clock,
  Lock,
  PencilLine,
  TriangleAlert,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/cn";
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

// The notice deadline status of a supply contract, as GET /contratos returns it.
export type ContractNoticeStatus =
  "EM_DIA" | "AVISAR" | "PRAZO_DE_AVISO_VENCIDO" | "VENCIDO";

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

const APPEARANCE_CLASSES: Record<Appearance, string> = {
  outline: "border-foreground text-foreground",
  filled: "border-foreground bg-foreground text-background",
  tinted: "border-highlight bg-highlight text-highlight-fg",
  dashed: "border-dashed border-muted text-foreground",
  error: "border-danger bg-danger-surface text-danger",
};

type StatusChipProps = { className?: string } & (
  | { status: ChipStatus; label?: never }
  | { status: ContractNoticeStatus; label: string }
);

function chipOf(props: StatusChipProps) {
  if (props.label !== undefined) {
    return { ...CONTRACT_CHIPS[props.status], text: props.label };
  }
  return CHIPS[props.status];
}

export function StatusChip(props: StatusChipProps) {
  const { text, icon: Icon, appearance } = chipOf(props);
  const { className } = props;

  return (
    <span
      data-appearance={appearance}
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-tile border px-2 text-caption font-semibold whitespace-nowrap",
        APPEARANCE_CLASSES[appearance],
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {text}
    </span>
  );
}
