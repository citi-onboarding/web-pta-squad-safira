import { X } from "lucide-react";
import { useId } from "react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/cn";

import { Button } from "./button";
import { FieldMessage } from "./field-message";
import { Input } from "./input";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  // Message shown under the field; it also marks the field invalid.
  error?: string;
  // Marks the field invalid when the message is shown elsewhere (e.g. a banner).
  invalid?: boolean;
  clearAction?: { label: string; onClear: () => void };
};

export function TextField({
  label,
  error,
  invalid,
  clearAction,
  className,
  "aria-describedby": describedBy,
  ...props
}: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const description =
    [describedBy, error ? messageId : undefined].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-caption font-semibold text-foreground"
      >
        {label}
      </label>
      <div className="relative">
        <Input
          {...props}
          id={id}
          className={cn(
            clearAction &&
              "pr-11 [&::-webkit-search-cancel-button]:appearance-none",
            className,
          )}
          aria-invalid={Boolean(error) || invalid || undefined}
          aria-describedby={description}
        />
        {clearAction ? (
          <Button
            variant="text"
            className="absolute inset-y-0 right-0 w-11"
            aria-label={clearAction.label}
            disabled={props.disabled}
            onClick={() => {
              clearAction.onClear();
              document.getElementById(id)?.focus();
            }}
          >
            <X aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      {error ? <FieldMessage id={messageId}>{error}</FieldMessage> : null}
    </div>
  );
}
