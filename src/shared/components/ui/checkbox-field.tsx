import { useId } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/cn";

type CheckboxFieldProps = Omit<ComponentProps<"input">, "id" | "type"> & {
  label: string;
};

// A native checkbox with its label beside it. The label toggles it too, and
// the row keeps the 44 px touch height.
export function CheckboxField({
  label,
  className,
  ...props
}: CheckboxFieldProps) {
  const id = useId();

  return (
    <div className={cn("flex min-h-11 items-center gap-2", className)}>
      <input
        id={id}
        type="checkbox"
        className="peer size-5 cursor-pointer accent-primary disabled:cursor-not-allowed"
        {...props}
      />
      <label
        htmlFor={id}
        className="cursor-pointer text-body text-foreground peer-disabled:cursor-not-allowed peer-disabled:text-disabled-fg"
      >
        {label}
      </label>
    </div>
  );
}
