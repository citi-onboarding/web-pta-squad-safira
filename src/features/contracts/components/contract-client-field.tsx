import { useQuery } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";

import { Button } from "@/shared/components/ui/button";
import { FieldMessage } from "@/shared/components/ui/field-message";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";
import {
  PortfolioTooLargeError,
  clientPortfolioQueryOptions,
} from "@/shared/lib/client-portfolio";
import { createClientSearch } from "@/shared/lib/client-search";

import { clientLabel, excerptText } from "../lib/contract-messages";
import type { ContractClient } from "@/shared/lib/contract-list";

// As many matches as the review shows before asking for a narrower term.
const MAX_MATCHES = 8;

type ContractClientFieldProps = {
  client: ApiClient;
  value: ContractClient | null;
  onChange: (value: ContractClient) => void;
  error?: string;
  excerpt?: string;
};

// The contract's client, searched like the client list: by company name, ERP
// code, or CNPJ with or without punctuation.
export function ContractClientField({
  client,
  value,
  onChange,
  error,
  excerpt,
}: ContractClientFieldProps) {
  const [term, setTerm] = useState("");
  const portfolio = useQuery(clientPortfolioQueryOptions(client));
  const search = useMemo(
    () => createClientSearch(portfolio.data ?? []),
    [portfolio.data],
  );
  const id = useId();
  const chosenId = `${id}-chosen`;
  const excerptId = `${id}-excerpt`;

  const matches = useMemo(
    () => (term.trim() === "" ? [] : search(term)),
    [search, term],
  );
  const shown = matches.slice(0, MAX_MATCHES);

  return (
    <div className="flex flex-col gap-1.5">
      <TextField
        type="search"
        label="Cliente"
        placeholder="Nome, código ou CNPJ"
        autoComplete="off"
        value={term}
        error={error}
        aria-describedby={
          [value ? chosenId : undefined, excerpt ? excerptId : undefined]
            .filter(Boolean)
            .join(" ") || undefined
        }
        onChange={(event) => {
          setTerm(event.target.value);
        }}
      />
      {value ? (
        <p id={chosenId} className="text-body font-semibold text-foreground">
          {clientLabel(value)}
        </p>
      ) : null}
      {excerpt ? (
        <p id={excerptId} className="text-caption text-muted">
          {excerptText(excerpt)}
        </p>
      ) : null}
      {/* A portfolio already read stays searchable when a new read fails. */}
      {term.trim() === "" ? null : portfolio.isPending ? (
        <p role="status" className="text-caption text-muted">
          Carregando clientes…
        </p>
      ) : portfolio.data === undefined &&
        portfolio.error instanceof PortfolioTooLargeError ? (
        <FieldMessage id={`${id}-load-error`}>
          A carteira tem mais clientes do que o portal consegue buscar. Avise a
          equipe de TI.
        </FieldMessage>
      ) : portfolio.data === undefined ? (
        <div className="flex flex-wrap items-center gap-3">
          <FieldMessage id={`${id}-load-error`}>
            Não foi possível carregar os clientes.
          </FieldMessage>
          <Button
            variant="text"
            onClick={() => {
              void portfolio.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      ) : matches.length === 0 ? (
        <p role="status" className="text-caption text-muted">
          Nenhum cliente encontrado.
        </p>
      ) : (
        <div className="flex flex-col gap-1">
          <ul
            aria-label="Clientes encontrados"
            className="flex flex-col divide-y divide-border rounded-tile border border-border"
          >
            {shown.map((match) => (
              <li key={match.id}>
                <Button
                  variant="text"
                  className="min-h-11 w-full justify-start px-3 text-left whitespace-normal no-underline"
                  onClick={() => {
                    onChange({
                      id: match.id,
                      codigoErp: match.codigoErp,
                      razaoSocial: match.razaoSocial,
                    });
                    setTerm("");
                  }}
                >
                  {clientLabel(match)}
                </Button>
              </li>
            ))}
          </ul>
          {matches.length > MAX_MATCHES ? (
            <p role="status" className="text-caption text-muted">
              {`Mostrando ${String(MAX_MATCHES)} de ${String(matches.length)} clientes. Refine a busca para ver mais.`}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
