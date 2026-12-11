import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { SellerChurnRiskBlock } from "@/features/churn-risk/components/seller-churn-risk-block";
import {
  CUSTOMERS_PER_PAGE,
  CustomerList,
} from "@/features/customers/components/customer-list";
import { CustomerSearch } from "@/features/customers/components/customer-search";
import { customerListAddress } from "@/features/customers/lib/customer-list-address";
import { Banner } from "@/shared/components/ui/banner";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import {
  clientPortfolioQueryOptions,
  PortfolioTooLargeError,
} from "@/shared/lib/client-portfolio";
import { createClientSearch } from "@/shared/lib/client-search";
import { paginate, parsePage } from "@/shared/lib/paginate";
import { coverageNotice } from "@/shared/lib/portfolio-coverage";

export function CustomersPage() {
  const client = useAuthApiClient();
  const session = useSession();
  const [searchParams, setSearchParams] = useSearchParams();
  const busca = searchParams.get("busca") ?? "";
  const pagina = parsePage(searchParams.get("pagina"));
  // The whole portfolio, once; the search and the pages happen here (design D2).
  const customers = useQuery(clientPortfolioQueryOptions(client));
  const search = useMemo(
    () => createClientSearch(customers.data ?? []),
    [customers.data],
  );
  const matches = useMemo(() => search(busca), [search, busca]);

  // The term and the page live in the address, so coming back from a profile
  // keeps them. A new term drops the page: it starts on the first one.
  // `replace` keeps typing out of the browser history, and
  // `preventScrollReset` keeps the page where it is while typing.
  const handleSearch = useCallback(
    (term: string) => {
      setSearchParams(term === "" ? {} : { busca: term }, {
        replace: true,
        preventScrollReset: true,
      });
    },
    [setSearchParams],
  );

  const portfolio = session.data?.papel === "VENDEDOR" ? "own" : "all";

  const coverages = session.data?.substituicoesEmVigor ?? [];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title-2 font-bold">Clientes</h1>
      {coverages.map((coverage) => (
        <Banner key={coverage.id} tone="info">
          {coverageNotice(coverage)}
        </Banner>
      ))}
      {/* E02 (US-028): the salesperson sees their high-risk clients first. */}
      {portfolio === "own" ? (
        <SellerChurnRiskBlock client={client} coverages={coverages} />
      ) : null}
      {/* A search term is short: the field does not need the whole width. */}
      <div className="max-w-xl">
        <CustomerSearch initialValue={busca} onSearch={handleSearch} />
      </div>
      {/* A failed reload keeps the list already on the screen. */}
      {customers.isPending ? (
        <LoadingState label="Carregando clientes…" />
      ) : customers.data === undefined ? (
        customers.error instanceof PortfolioTooLargeError ? (
          <ErrorState message="A carteira tem mais clientes do que o portal consegue buscar. Avise a equipe de TI." />
        ) : (
          <ErrorState
            message="Não foi possível carregar os clientes. Tente de novo."
            onRetry={() => void customers.refetch()}
          />
        )
      ) : (
        <CustomerList
          results={paginate(matches, pagina, CUSTOMERS_PER_PAGE)}
          portfolio={portfolio}
          coverages={coverages}
          busca={busca}
          hrefForPage={(page) => customerListAddress(busca, page)}
        />
      )}
    </div>
  );
}
