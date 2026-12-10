import { Check, Clock, TrendingDown, TriangleAlert } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/cn";

export type RiskChipValue = "ALTO" | "MEDIO" | "BAIXO" | "CONTATO_ATRASADO";

type Appearance = "outline" | "filled" | "tinted";

// A churn-risk band, or a late contact. No green or yellow, and red stays
// for errors: the words, the fill and the icon tell them apart (DESIGN.md,
// "Status chip").
const CHIPS: Record<
  RiskChipValue,
  { text: string; icon: LucideIcon; appearance: Appearance }
> = {
  ALTO: { text: "Risco alto", icon: TriangleAlert, appearance: "filled" },
  MEDIO: { text: "Risco médio", icon: TrendingDown, appearance: "tinted" },
  BAIXO: { text: "Risco baixo", icon: Check, appearance: "outline" },
  CONTATO_ATRASADO: {
    text: "Contato atrasado",
    icon: Clock,
    appearance: "tinted",
  },
};

const APPEARANCE_CLASSES: Record<Appearance, string> = {
  outline: "border-foreground text-foreground",
  filled: "border-foreground bg-foreground text-background",
  tinted: "border-highlight bg-highlight text-highlight-fg",
};

type RiskChipProps = {
  value: RiskChipValue;
  className?: string;
};

export function RiskChip({ value, className }: RiskChipProps) {
  const { text, icon: Icon, appearance } = CHIPS[value];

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
