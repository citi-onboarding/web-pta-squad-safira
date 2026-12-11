import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { ProfileContact } from "@/features/churn-risk/components/profile-contact";
import { CHURN_RISK_PATH } from "@/shared/lib/app-paths";
import { CustomerDetail } from "@/features/customers/components/customer-detail";
import { CustomerOrders } from "@/features/customers/components/customer-orders";
import { customerListAddress } from "@/features/customers/lib/customer-list-address";
import { customerQueryOptions } from "@/features/customers/queries/customers-query";
import { BackLink } from "@/shared/components/ui/back-link";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { fromOfState, isOriginAt } from "@/shared/lib/navigation-origin";

// The list sends the search and the page in the navigation state
// (customer-list.tsx), so "← Clientes" returns to them.
function listAddress(state: unknown): string {
  if (typeof state !== "object" || state === null) {
    return customerListAddress("", 1);
  }
  const busca =
    "busca" in state && typeof state.busca === "string" ? state.busca : "";
  const pagina =
    "pagina" in state &&
    typeof state.pagina === "number" &&
    Number.isInteger(state.pagina)
      ? state.pagina
      : 1;
  return customerListAddress(busca, pagina);
}

// The clients at risk page sends its address, filters included, as the
// navigation origin (churn-risk-list.tsx), so the back link returns to it.
function backLinkFor(state: unknown): { to: string; label: string } {
  const origin = fromOfState(state);
  if (origin && isOriginAt(origin, CHURN_RISK_PATH)) {
    return { to: origin, label: "Clientes em risco" };
  }
  return { to: listAddress(state), label: "Clientes" };
}

// Without the client's name, the page still needs a title for screen readers;
// on the screen the message already says what happened.
function PageTitle() {
  return <h1 className="sr-only">Ficha do cliente</h1>;
}

export function CustomerPage() {
  const { id = "" } = useParams();
  const back = backLinkFor(useLocation().state);
  const client = useAuthApiClient();
  const session = useSession();
  const queryClient = useQueryClient();
  const customerQuery = customerQueryOptions(client, id);
  const customer = useQuery(customerQuery);
  const role = session.data?.papel;

  if (customer.isPending) {
    return <LoadingState label="Carregando cliente…" />;
  }

  if (customer.isError) {
    return (
      <div className="flex flex-col gap-6">
        <PageTitle />
        <BackLink to={back.to} label={back.label} />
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
        <BackLink to={back.to} label={back.label} />
        <EmptyState message="Cliente não encontrado." />
      </div>
    );
  }

  const canStartOrders = role === "VENDEDOR" || role === "GERENTE";
  // Finance can open order details from the profile with read-only access.
  const canOpenOrderDetails = canStartOrders || role === "FINANCEIRO";

  return (
    <CustomerDetail
      customer={customer.data}
      coverages={session.data?.substituicoesEmVigor}
      canStartOrders={canStartOrders}
      backTo={back.to}
      backLabel={back.label}
      riskContact={
        <ProfileContact
          client={client}
          customerId={customer.data.id}
          scope={
            role === "GERENTE" || role === "FINANCEIRO" ? "all" : "assigned"
          }
          listed={
            customer.data.risco !== null &&
            customer.data.risco.faixa !== "BAIXO"
          }
          canRecord={role === "GERENTE" || role === "VENDEDOR"}
          onRiskChanged={() => {
            void queryClient.invalidateQueries({
              queryKey: customerQuery.queryKey,
            });
          }}
        />
      }
      orders={
        <CustomerOrders
          client={client}
          customerId={customer.data.id}
          ultimoPedidoEm={customer.data.ultimoPedidoEm}
          linkOrders={canOpenOrderDetails}
        />
      }
    />
  );
}
