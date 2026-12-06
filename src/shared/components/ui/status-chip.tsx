import {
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

const APPEARANCE_CLASSES: Record<Appearance, string> = {
  outline: "border-foreground text-foreground",
  filled: "border-foreground bg-foreground text-background",
  tinted: "border-highlight bg-highlight text-highlight-fg",
  dashed: "border-dashed border-muted text-foreground",
  error: "border-danger bg-danger-surface text-danger",
};

type StatusChipProps = {
  status: ChipStatus;
  className?: string;
};

export function StatusChip({ status, className }: StatusChipProps) {
  const { text, icon: Icon, appearance } = CHIPS[status];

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
