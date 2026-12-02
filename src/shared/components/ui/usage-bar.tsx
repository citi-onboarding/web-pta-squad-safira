import { cn } from "@/shared/lib/cn";

type UsageBarProps = {
  // How much is used and how much was available, in the same unit.
  used: number;
  available: number;
  className?: string;
};

// A bar of how much of an available amount is used, full and in the error
// color when the use passes it. Decorative: the numbers are written next to it.
export function UsageBar({ used, available, className }: UsageBarProps) {
  const over = used > available || (available <= 0 && used > 0);
  const share =
    over || available <= 0 ? (over ? 100 : 0) : (used / available) * 100;
  const width = `${String(Math.max(0, Math.min(100, Math.round(share))))}%`;

  return (
    <div
      data-slot="usage-bar"
      data-over={over}
      aria-hidden="true"
      className={cn(
        "h-2 w-full overflow-hidden rounded-tile bg-border",
        className,
      )}
    >
      <div
        className={cn("h-full", over ? "bg-danger" : "bg-primary")}
        style={{ width }}
      />
    </div>
  );
}
