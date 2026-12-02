import { useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { CustomerDetail } from "@/features/customers/components/customer-detail";
import { customerQueryOptions } from "@/features/customers/queries/customers-query";
import { BackLink } from "@/shared/components/ui/back-link";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";

// The list sends the search and the page in the navigation state
// (customer-list.tsx), so "← Clientes" returns to them.
function listAddress(state: unknown): string {
  const params = new URLSearchParams();
  if (typeof state === "object" && state !== null) {
    if (
      "busca" in state &&
      typeof state.busca === "string" &&
      state.busca !== ""
    ) {
      params.set("busca", state.busca);
    }
    if (
      "pagina" in state &&
      typeof state.pagina === "number" &&
      Number.isInteger(state.pagina) &&
      state.pagina > 1
    ) {
      params.set("pagina", String(state.pagina));
    }
  }
  const query = params.toString();
  return query === "" ? "/clientes" : `/clientes?${query}`;
}

// Without the client's name, the page still needs a title for screen readers;
// on the screen the message already says what happened.
function PageTitle() {
  return <h1 className="sr-only">Ficha do cliente</h1>;
}

export function CustomerPage() {
  const { id = "" } = useParams();
  const backTo = listAddress(useLocation().state);
  const client = useAuthApiClient();
  const session = useSession();
  const customer = useQuery(customerQueryOptions(client, id));
  const role = session.data?.papel;

  if (customer.isPending) {
    return <LoadingState label="Carregando cliente…" />;
  }

  if (customer.isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle />
        <BackLink to={backTo} label="Clientes" />
        <ErrorState
          message="Não foi possível carregar o cliente. Tente de novo."
          onRetry={() => void customer.refetch()}
        />
      </div>
    );
  }

  // Missing or in another portfolio: the API does not say which (RN-08).
  if (customer.data === null) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle />
        <BackLink to={backTo} label="Clientes" />
        <EmptyState message="Cliente não encontrado." />
      </div>
    );
  }

  return (
    <CustomerDetail
      customer={customer.data}
      canStartOrders={role === "VENDEDOR" || role === "GERENTE"}
      backTo={backTo}
    />
  );
}
