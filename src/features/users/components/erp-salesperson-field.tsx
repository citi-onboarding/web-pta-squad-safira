import { useQuery } from "@tanstack/react-query";

import { Button } from "@/shared/components/ui/button";
import { SelectField } from "@/shared/components/ui/select-field";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { erpSalespersonOptions } from "../lib/user-form";
import { erpSalespeopleQueryOptions } from "../queries/users-query";
import {
  CHOOSE_ERP_SALESPERSON,
  ERP_SALESPEOPLE_LOAD_FAILED,
  TRY_AGAIN,
} from "../types/user-messages";

type ErpSalespersonFieldProps = {
  client: ApiClient;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  // The edited user, whose own name stays available.
  editedUserId?: string;
};

// "Vendedor no ERP": the names of the synchronized clients' salespeople.
export function ErpSalespersonField({
  client,
  value,
  onChange,
  error,
  editedUserId,
}: ErpSalespersonFieldProps) {
  const salespeople = useQuery(erpSalespeopleQueryOptions(client));

  if (salespeople.isError && !salespeople.isFetching) {
    return (
      <div className="flex flex-col gap-1.5">
        <p className="text-caption font-semibold text-foreground">
          Vendedor no ERP
        </p>
        <p className="text-body text-danger">{ERP_SALESPEOPLE_LOAD_FAILED}</p>
        <Button
          variant="text"
          className="self-start"
          onClick={() => void salespeople.refetch()}
        >
          {TRY_AGAIN}
        </Button>
      </div>
    );
  }

  return (
    <SelectField
      label="Vendedor no ERP"
      value={value}
      error={error}
      options={
        salespeople.data === undefined
          ? [{ value: "", label: CHOOSE_ERP_SALESPERSON }]
          : erpSalespersonOptions(salespeople.data, editedUserId)
      }
      onChange={(event) => {
        onChange(event.target.value);
      }}
    />
  );
}
