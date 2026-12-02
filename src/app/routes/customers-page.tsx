import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import {
  CUSTOMERS_PER_PAGE,
  CustomerList,
} from "@/features/customers/components/customer-list";
import { CustomerSearch } from "@/features/customers/components/customer-search";
import { createCustomerSearch } from "@/features/customers/lib/search-customers";
import { customerPortfolioQueryOptions } from "@/features/customers/queries/customers-query";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { paginate, parsePage } from "@/shared/lib/paginate";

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
  const pagina = parsePage(searchParams.get("pagina"));
  // The whole portfolio, once; the search and the pages happen here (D2).
  const customers = useQuery(customerPortfolioQueryOptions(client));
  const search = useMemo(
    () => createCustomerSearch(customers.data ?? []),
    [customers.data],
  );
  const matches = useMemo(() => search(busca), [search, busca]);

  // The term and the page live in the address, so coming back from a profile
  // keeps them. A new term drops the page: it starts on the first one.
  // `replace` keeps typing out of the browser history, `preventScrollReset`
  // keeps the page where it is while typing, and the state marks the address
  // changes that come from the field itself.
  const handleSearch = useCallback(
    (term: string) => {
      setSearchParams(term === "" ? {} : { busca: term }, {
        replace: true,
        preventScrollReset: true,
        state: { fromSearch: true },
      });
    },
    [setSearchParams],
  );

  const hrefForPage = useCallback(
    (page: number) => {
      const params = new URLSearchParams();
      if (busca !== "") {
        params.set("busca", busca);
      }
      if (page > 1) {
        params.set("pagina", String(page));
      }
      const query = params.toString();
      return query === "" ? "/clientes" : `/clientes?${query}`;
    },
    [busca],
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
          results={paginate(matches, pagina, CUSTOMERS_PER_PAGE)}
          portfolio={portfolio}
          busca={busca}
          hrefForPage={hrefForPage}
        />
      )}
    </div>
  );
}
