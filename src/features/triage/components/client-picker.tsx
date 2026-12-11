import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import { StatusChip } from "@/shared/components/ui/status-chip";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { clientPortfolioQueryOptions } from "@/shared/lib/client-portfolio";
import { createClientSearch } from "@/shared/lib/client-search";
import { formatMoney } from "@/shared/lib/format-money";

import { chooseTriageClient } from "../api/choose-triage-client";
import { documentTotal } from "../lib/order-review";
import type { ItemReviews } from "../lib/order-review";
import { alertTone, chooseProblem } from "../lib/triage-problems";
import { triageQueryOptions } from "../queries/triage-query";
import {
  CHOOSE_FAILED,
  CHOOSE_NOT_FOUND,
  partialTotal,
} from "../types/triage-messages";
import type { TriageOrder, TriageResult } from "../types/triage";

// As many search matches as the review shows, like the other searches.
const MAX_MATCHES = 8;

function howIdentified(result: TriageResult, vendedor: string): string {
  const chosen = result.passos.some((step) => step.acao === "SELECT_CUSTOMER");
  if (chosen) {
    return `Escolhido na triagem · carteira de ${vendedor}`;
  }
  if (result.identificacao === "CNPJ") {
    return `Identificado pelo CNPJ ${result.cnpjNoDocumento ?? result.cliente?.cnpj ?? ""} do documento · carteira de ${vendedor}`;
  }
  if (result.identificacao === "INDICADO") {
    return `Indicado no envio · carteira de ${vendedor}`;
  }
  return `Escolhido na triagem · carteira de ${vendedor}`;
}

function askForClient(result: TriageResult): string {
  const name = result.nomeNoDocumento;
  if (name !== null && result.cnpjNoDocumento === null) {
    return `O documento não tem CNPJ. Ele cita "${name}". Escolha o cliente:`;
  }
  if (name !== null && result.cnpjNoDocumento !== null) {
    return `O CNPJ ${result.cnpjNoDocumento} não identificou o cliente. Ele cita "${name}". Escolha o cliente:`;
  }
  return "O agente não identificou o cliente do documento. Escolha o cliente:";
}

type ClientSectionProps = {
  client: ApiClient;
  result: TriageResult;
  // Only a triage awaiting confirmation takes a new client.
  editable: boolean;
  reviews: ItemReviews;
};

function OrderTotals({
  order,
  reviews,
}: {
  order: TriageOrder;
  reviews: ItemReviews;
}) {
  const { totalCentavos, leftOut } = documentTotal(order.itens, reviews);
  return (
    <div className="flex flex-col text-body tabular-nums">
      <p>{`Total pelo preço do ERP: ${formatMoney(order.totalErpCentavos)}`}</p>
      <p>{`Total pelo preço do PDF: ${formatMoney(totalCentavos)}`}</p>
      {leftOut > 0 ? (
        <p className="text-caption text-muted">{partialTotal(leftOut)}</p>
      ) : null}
    </div>
  );
}

// The client of the document: identified, indicated, or chosen by a person
// with PUT /triagem/:id/cliente, and the registry alerts about it.
export function ClientSection({
  client,
  result,
  editable,
  reviews,
}: ClientSectionProps) {
  const queryClient = useQueryClient();
  const [replacing, setReplacing] = useState(false);
  const headingId = useId();
  const { cliente } = result;
  const key = triageQueryOptions(client, result.id).queryKey;

  const choose = useMutation({
    mutationFn: (clienteId: string) =>
      chooseTriageClient(client, result.id, clienteId),
    onSuccess: (updated) => {
      queryClient.setQueryData(key, updated);
      setReplacing(false);
    },
    onError: (error) => {
      if (chooseProblem(error) === "CONFLICT") {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
  const problem = choose.isError ? chooseProblem(choose.error) : null;

  const limit =
    result.tipo === "PEDIDO" ? result.pedido?.limiteDisponivelCentavos : null;
  const totals =
    editable && result.tipo === "PEDIDO" && result.pedido?.temItemNoCatalogo ? (
      <OrderTotals order={result.pedido} reviews={reviews} />
    ) : null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-title-3 font-semibold">
        Cliente
      </h2>
      {cliente ? (
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-body font-semibold">
              {`${cliente.razaoSocial} · ${cliente.codigoErp}`}
            </p>
            <StatusChip status={cliente.status} />
          </div>
          <p className="text-caption text-muted">{`${cliente.cidade}/${cliente.uf}`}</p>
          <p className="text-body">
            {howIdentified(result, cliente.codigoVendedor)}
          </p>
          {limit !== null && limit !== undefined ? (
            <p className="text-body">
              {`Limite disponível: ${formatMoney(limit)}`}
            </p>
          ) : null}
          {totals}
          {editable && !replacing ? (
            <Button
              variant="text"
              className="self-start"
              onClick={() => {
                setReplacing(true);
              }}
            >
              Trocar cliente
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <p className="text-body">
            {editable ? askForClient(result) : "Nenhum cliente escolhido."}
          </p>
          {totals}
        </>
      )}

      {editable && (cliente === null || replacing) ? (
        <ClientChoice
          client={client}
          candidates={result.candidatos}
          busy={choose.isPending}
          onChoose={(clienteId) => {
            choose.mutate(clienteId);
          }}
        />
      ) : null}
      {replacing ? (
        <Button
          variant="text"
          className="self-start"
          onClick={() => {
            setReplacing(false);
          }}
        >
          Cancelar
        </Button>
      ) : null}

      {problem === "CLIENTE_NAO_ENCONTRADO" ? (
        <Banner tone="error">{CHOOSE_NOT_FOUND}</Banner>
      ) : choose.isError && problem === null ? (
        <Banner tone="error">{CHOOSE_FAILED}</Banner>
      ) : null}

      {result.alertas.map((alert, index) => (
        <Banner
          key={`${String(index)}-${alert.categoria}`}
          tone={alertTone(alert.categoria)}
        >
          {alert.detalhe}
        </Banner>
      ))}
    </section>
  );
}

type ClientChoiceProps = {
  client: ApiClient;
  candidates: TriageResult["candidatos"];
  busy: boolean;
  onChoose: (clienteId: string) => void;
};

function ClientChoice({
  client,
  candidates,
  busy,
  onChoose,
}: ClientChoiceProps) {
  const [searching, setSearching] = useState(false);
  const [term, setTerm] = useState("");
  const portfolio = useQuery({
    ...clientPortfolioQueryOptions(client),
    enabled: searching,
  });
  const search = useMemo(
    () => createClientSearch(portfolio.data ?? []),
    [portfolio.data],
  );
  const matches = useMemo(
    () => (term.trim() === "" ? [] : search(term)),
    [search, term],
  );

  return (
    <div className="flex flex-col gap-2">
      {candidates.length > 0 ? (
        <ul aria-label="Clientes candidatos" className="flex flex-col gap-2">
          {candidates.map((candidate) => (
            <li key={candidate.id}>
              <Button
                variant="secondary"
                className="h-auto min-h-11 w-full justify-start py-2 text-left whitespace-normal"
                disabled={busy}
                onClick={() => {
                  onChoose(candidate.id);
                }}
              >
                {`${candidate.razaoSocial} · ${candidate.codigoErp} · ${candidate.cidade}/${candidate.uf}`}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {searching ? (
        <div className="flex flex-col gap-2">
          <TextField
            type="search"
            label="Buscar cliente"
            placeholder="Nome, código ou CNPJ"
            autoComplete="off"
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
            }}
          />
          {term.trim() === "" ? null : portfolio.isPending ? (
            <p role="status" className="text-caption text-muted">
              Carregando clientes…
            </p>
          ) : portfolio.isError ? (
            <p role="alert" className="text-caption text-danger">
              Não foi possível carregar os clientes.
            </p>
          ) : matches.length === 0 ? (
            <p role="status" className="text-caption text-muted">
              Nenhum cliente encontrado.
            </p>
          ) : (
            <ul
              aria-label="Clientes encontrados"
              className="flex flex-col divide-y divide-border rounded-tile border"
            >
              {matches.slice(0, MAX_MATCHES).map((match) => (
                <li key={match.id}>
                  <Button
                    variant="text"
                    className="min-h-11 w-full justify-start px-3 text-left whitespace-normal no-underline"
                    disabled={busy}
                    onClick={() => {
                      onChoose(match.id);
                    }}
                  >
                    {`${match.razaoSocial} · ${match.codigoErp}`}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <Button
          variant="text"
          className="self-start"
          onClick={() => {
            setSearching(true);
          }}
        >
          Buscar outro cliente…
        </Button>
      )}
    </div>
  );
}
