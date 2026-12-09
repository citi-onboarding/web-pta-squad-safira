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
import { formatDateTime } from "@/shared/lib/format-date-time";

import { CHURN_RISK_PATH } from "../lib/churn-risk-address";
import { hasCurrentContact } from "../lib/current-contact";
import { churnRiskListQueryOptions } from "../queries/churn-risk-query";
import {
  CHURN_RISK_TITLE,
  LOADING_RISKS,
  SEE_ALL_AT_RISK,
  SELLER_BLOCK_LIST,
  SELLER_BLOCK_TEXT,
  SELLER_NOBODY_AT_HIGH_RISK,
  SELLER_RISKS_LOAD_FAILED,
  calculatedAt,
} from "../types/churn-risk-messages";
import { RecordContactButton } from "./contact-state";
import { SellerContact } from "./seller-contact";
import { useContactRecording } from "./use-contact-recording";

// E02 (US-028): the high-risk clients of the salesperson's own portfolio, on
// their initial page. The server keeps the list to the session's portfolio
// (RN-08); this block keeps the high band of the list the page "Clientes em
// risco" also reads, so both share the cache. The salesperson records the
// contact attempt here (question 20), with the page's dialog.
export function SellerChurnRiskBlock({ client }: { client: ApiClient }) {
  const titleId = useId();
  const list = useQuery(churnRiskListQueryOptions(client, {}, "assigned"));
  const contact = useContactRecording(client);

  // Before the first calculation there is nothing to say here.
  if (list.data && list.data.calculadoEm === null) {
    return null;
  }

  let content;
  if (list.data) {
    const high = list.data.itens.filter((item) => item.faixa === "ALTO");
    content =
      high.length === 0 ? (
        <p className="text-body text-muted">{SELLER_NOBODY_AT_HIGH_RISK}</p>
      ) : (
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
              <span className="text-body">{item.motivoPrincipal}</span>
              <span className="text-caption">
                <SellerContact item={item} />
              </span>
              {hasCurrentContact(item) ? null : (
                <span>
                  <RecordContactButton
                    item={item}
                    onRecordContact={contact.start}
                  />
                </span>
              )}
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
        {contact.notice}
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
      {contact.dialog}
    </Card>
  );
}
