import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { CustomerList } from "@/features/customers/components/customer-list";
import { CustomerSearch } from "@/features/customers/components/customer-search";
import { customersQueryOptions } from "@/features/customers/queries/customers-query";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";

function isFromSearch(state: unknown): boolean {
  return (
    typeof state === "object" &&
    state !== null &&
    "fromSearch" in state &&
    state.fromSearch === true
  );
}

export function CustomersPage() {
  const client = useAuthApiClient();
  const session = useSession();
  const [searchParams, setSearchParams] = useSearchParams();
  const busca = searchParams.get("busca") ?? "";
  const customers = useQuery(customersQueryOptions(client, { busca }));

  // The term lives in the address, so coming back from a profile keeps it.
  // `replace` keeps typing out of the browser history; the state marks the
  // address changes that come from the field itself.
  const handleSearch = useCallback(
    (term: string) => {
      setSearchParams(term === "" ? {} : { busca: term }, {
        replace: true,
        state: { fromSearch: true },
      });
    },
    [setSearchParams],
  );

  // When the address changes from outside the field (the "Clientes" menu
  // entry, for example), the field starts again from the new address.
  const location = useLocation();
  const [field, setField] = useState({ key: location.key, version: 0 });
  if (field.key !== location.key) {
    setField({
      key: location.key,
      version: isFromSearch(location.state) ? field.version : field.version + 1,
    });
  }

  const portfolio = session.data?.papel === "VENDEDOR" ? "own" : "all";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title-2 font-bold">Clientes</h1>
      {/* A search term is short: the field does not need the whole width. */}
      <div className="max-w-xl">
        <CustomerSearch
          key={field.version}
          initialValue={busca}
          onSearch={handleSearch}
        />
      </div>
      {customers.isPending ? (
        <LoadingState label="Carregando clientes…" />
      ) : customers.isError ? (
        <ErrorState
          message="Não foi possível carregar os clientes. Tente de novo."
          onRetry={() => void customers.refetch()}
        />
      ) : (
        <CustomerList
          page={customers.data}
          portfolio={portfolio}
          busca={busca}
        />
      )}
    </div>
  );
}
