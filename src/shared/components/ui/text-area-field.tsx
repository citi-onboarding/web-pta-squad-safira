import { useId } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/cn";

import { FieldMessage } from "./field-message";

type TextAreaFieldProps = Omit<ComponentProps<"textarea">, "id"> & {
  label: string;
  // A short help under the field, such as its size limit.
  hint?: string;
  // Message shown under the field; it also marks the field invalid.
  error?: string;
};

// A field for a few lines of free text, with the look of TextField.
export function TextAreaField({
  label,
  hint,
  error,
  className,
  ...props
}: TextAreaFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const messageId = `${id}-message`;
  const description =
    [hint ? hintId : undefined, error ? messageId : undefined]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-caption font-semibold text-foreground"
      >
        {label}
      </label>
      <textarea
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={description}
        className={cn(
          "min-h-24 w-full min-w-0 resize-y rounded-tile border border-input bg-surface px-3 py-2.5 text-body text-foreground transition-colors placeholder:text-muted/80 enabled:hover:border-muted disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-fg aria-invalid:border-danger aria-invalid:shadow-[inset_0_0_0_1px_var(--danger)]",
          className,
        )}
      />
      {hint ? (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      ) : null}
      {error ? <FieldMessage id={messageId}>{error}</FieldMessage> : null}
    </div>
  );
}
