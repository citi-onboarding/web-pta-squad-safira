import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import { Modal } from "@/shared/components/ui/modal";
import { RemoteContent } from "@/shared/components/ui/remote-content";
import { SelectField } from "@/shared/components/ui/select-field";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { fieldErrorsFor, problemCode } from "../lib/substitution-problem";
import type { SubstitutionErrors } from "../lib/substitution-problem";
import {
  SALESPEOPLE_KEY,
  substitutionSalespeopleQueryOptions,
  useCreateSubstitution,
} from "../queries/substitutions-query";
import * as text from "../types/substitution-messages";
import type { NewSubstitution } from "../types/substitutions";

const EMPTY: NewSubstitution = {
  vendedorId: "",
  substitutoId: "",
  inicio: "",
  fim: "",
};

const MISSING: Record<keyof NewSubstitution, string> = {
  vendedorId: text.MISSING_SALESPERSON,
  substitutoId: text.MISSING_SUBSTITUTE,
  inicio: text.MISSING_START,
  fim: text.MISSING_END,
};

function missingFields(values: NewSubstitution): SubstitutionErrors {
  const errors: SubstitutionErrors = {};
  for (const field of Object.keys(MISSING) as (keyof NewSubstitution)[]) {
    if (values[field] === "") {
      errors[field] = MISSING[field];
    }
  }
  return errors;
}

type SubstitutionFormProps = {
  client: ApiClient;
  onClose: () => void;
  onCreated: () => void;
};

// "Indicar substituto". The server owns the rules; the form only asks for the
// four fields and shows each refusal next to the field it is about.
export function SubstitutionForm({
  client,
  onClose,
  onCreated,
}: SubstitutionFormProps) {
  const salespeople = useQuery(substitutionSalespeopleQueryOptions(client));
  const create = useCreateSubstitution(client);
  const queryClient = useQueryClient();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<SubstitutionErrors>({});
  const [failed, setFailed] = useState(false);

  function change(field: keyof NewSubstitution, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function submit() {
    const missing = missingFields(values);
    setErrors(missing);
    setFailed(false);
    if (Object.keys(missing).length > 0) {
      return;
    }
    create.mutate(values, {
      onSuccess: () => {
        onCreated();
        onClose();
      },
      onError: (error) => {
        const refused = fieldErrorsFor(error, values);
        setErrors(refused ?? {});
        setFailed(refused === null);
        // Someone is no longer a salesperson: the choices are old.
        if (problemCode(error) === "VENDEDOR_INVALIDO") {
          void queryClient.invalidateQueries({ queryKey: SALESPEOPLE_KEY });
        }
      },
    });
  }

  return (
    <Modal
      open
      onOpenChange={onClose}
      title={text.NAME_SUBSTITUTE}
      actionLabel={text.NAME_SUBSTITUTE}
      onAction={submit}
      actionDisabled={salespeople.data === undefined}
      actionLoading={create.isPending}
    >
      <RemoteContent
        data={salespeople.data}
        isFetching={salespeople.isFetching}
        isError={salespeople.isError}
        loadingLabel={text.LOADING_SALESPEOPLE}
        errorMessage={text.SALESPEOPLE_LOAD_FAILED}
        onRetry={() => void salespeople.refetch()}
      >
        {(people) => {
          const options = (placeholder: string) => [
            { value: "", label: placeholder },
            ...people.map(({ id, nome }) => ({ value: id, label: nome })),
          ];

          return (
            <div className="flex flex-col gap-4">
              {failed ? (
                <Banner tone="error">{text.CREATE_FAILED}</Banner>
              ) : null}
              <SelectField
                label={text.SALESPERSON_FIELD}
                options={options(text.CHOOSE_SALESPERSON)}
                value={values.vendedorId}
                error={errors.vendedorId}
                onChange={(event) => {
                  change("vendedorId", event.target.value);
                }}
              />
              <SelectField
                label={text.SUBSTITUTE_FIELD}
                options={options(text.CHOOSE_SUBSTITUTE)}
                value={values.substitutoId}
                error={errors.substitutoId}
                onChange={(event) => {
                  change("substitutoId", event.target.value);
                }}
              />
              <TextField
                label={text.START_FIELD}
                type="date"
                value={values.inicio}
                error={errors.inicio}
                onChange={(event) => {
                  change("inicio", event.target.value);
                }}
              />
              <TextField
                label={text.END_FIELD}
                type="date"
                value={values.fim}
                error={errors.fim}
                onChange={(event) => {
                  change("fim", event.target.value);
                }}
              />
            </div>
          );
        }}
      </RemoteContent>
    </Modal>
  );
}
