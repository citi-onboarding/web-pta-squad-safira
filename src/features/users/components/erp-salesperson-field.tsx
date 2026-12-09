import { useId } from "react";

import { Button } from "@/shared/components/ui/button";
import { FieldMessage } from "@/shared/components/ui/field-message";
import { SelectField } from "@/shared/components/ui/select-field";

import { erpSalespersonOptions } from "../lib/user-form";
import { ERP_SALESPEOPLE_LOAD_FAILED, TRY_AGAIN } from "../types/user-messages";
import type { ErpSalesperson } from "../types/users";

type ErpSalespersonFieldProps = {
  // The ERP names the form read; undefined until they load.
  salespeople: readonly ErpSalesperson[] | undefined;
  // Whether the names could not load and no read is running.
  failed: boolean;
  onRetry: () => void;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  // The edited user, whose own name stays available.
  editedUserId?: string;
};

// "Vendedor no ERP": the names of the synchronized clients' salespeople.
export function ErpSalespersonField({
  salespeople,
  failed,
  onRetry,
  value,
  onChange,
  error,
  editedUserId,
}: ErpSalespersonFieldProps) {
  const messageId = useId();

  // A failed read again keeps the names already loaded.
  if (salespeople === undefined && failed) {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="text-caption font-semibold text-foreground">
          Vendedor no ERP
        </p>
        <p className="text-body text-danger">{ERP_SALESPEOPLE_LOAD_FAILED}</p>
        <Button
          variant="text"
          className="self-start"
          aria-describedby={error ? messageId : undefined}
          onClick={onRetry}
        >
          {TRY_AGAIN}
        </Button>
        {error ? <FieldMessage id={messageId}>{error}</FieldMessage> : null}
      </div>
    );
  }

  return (
    <SelectField
      label="Vendedor no ERP"
      value={value}
      error={error}
      options={erpSalespersonOptions(salespeople, editedUserId, value)}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    />
  );
}
