import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "react-router-dom";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { apiTimestamp } from "@/shared/lib/datetime";
import { FIGURE } from "@/shared/lib/figure";
import { CHURN_RISK_PATH } from "@/shared/lib/app-paths";
import { formatDateTime } from "@/shared/lib/format-date-time";

import { useContactRecording } from "../lib/use-contact-recording";
import { churnRiskListQueryOptions } from "../queries/churn-risk-query";
import {
  CHURN_RISK_TITLE,
  LOADING_RISKS,
  SEE_ALL_AT_RISK,
  SELLER_BLOCK_LIST,
  SELLER_BLOCK_TEXT,
  SELLER_RISKS_LOAD_FAILED,
  calculatedAt,
} from "../types/churn-risk-messages";
import { PortfolioLabel } from "@/shared/components/ui/portfolio-label";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";
import { ContactRecording } from "./contact-recording";
import { ContactState } from "./contact-state";

// E02 (US-028): the high-risk clients of the salesperson's own portfolio, on
// their initial page. The server keeps the list to the session's portfolio
// (RN-08); this block keeps the high band of the list the page "Clientes em
// risco" also reads, so both share the cache. The salesperson records the
// contact attempt here (question 20), with the page's dialog.
type SellerChurnRiskBlockProps = {
  client: ApiClient;
  // The portfolios the salesperson covers today (S3T18).
  coverages?: readonly ActiveSubstitution[];
};

export function SellerChurnRiskBlock({
  client,
  coverages = [],
}: SellerChurnRiskBlockProps) {
  const titleId = useId();
  const list = useQuery(churnRiskListQueryOptions(client, {}, "assigned"));
  const contact = useContactRecording(client);

  const high = list.data?.itens.filter((item) => item.faixa === "ALTO");

  // Before the first calculation, or without a high-risk client, there is
  // nothing to say here (PM review of 09/12), unless the block still shows
  // the message of a contact sent from it.
  if (high?.length === 0 && contact.notice === null) {
    return null;
  }

  let content;
  if (high) {
    content =
      high.length === 0 ? null : (
        <ul aria-label={SELLER_BLOCK_LIST} className="flex flex-col divide-y">
          {high.map((item) => (
            <li
              key={item.riscoId}
              className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0"
            >
              <Link
                to={`/clientes/${item.cliente.id}`}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                {item.cliente.razaoSocial}
              </Link>
              <PortfolioLabel
                coverages={coverages}
                codigoVendedor={item.codigoVendedor}
                className="self-start"
              />
              <span className="text-body">{item.motivoPrincipal}</span>
              <div className="text-caption">
                <ContactState
                  variant="compact"
                  item={item}
                  onRecordContact={contact.start}
                />
              </div>
            </li>
          ))}
        </ul>
      );
  } else if (list.isError) {
    content = (
      <ErrorState
        message={SELLER_RISKS_LOAD_FAILED}
        onRetry={() => void list.refetch()}
        className="py-2"
      />
    );
  } else {
    content = <LoadingState label={LOADING_RISKS} className="min-h-0" />;
  }

  const calculadoEm = list.data?.calculadoEm;

  return (
    <Card aria-labelledby={titleId}>
      <CardHeader>
        <CardTitle id={titleId}>{CHURN_RISK_TITLE}</CardTitle>
        <CardDescription>{SELLER_BLOCK_TEXT}</CardDescription>
        {calculadoEm ? (
          <p className={`text-caption text-muted ${FIGURE}`}>
            {calculatedAt(formatDateTime(apiTimestamp(calculadoEm)))}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ContactRecording recording={contact} />
        {content}
      </CardContent>
      {list.data ? (
        <CardFooter>
          <Link
            to={CHURN_RISK_PATH}
            className="text-body font-semibold text-primary underline-offset-4 hover:underline"
          >
            {SEE_ALL_AT_RISK}
          </Link>
        </CardFooter>
      ) : null}
    </Card>
  );
}
