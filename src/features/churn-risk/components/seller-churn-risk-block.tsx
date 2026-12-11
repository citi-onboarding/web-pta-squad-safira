import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { ErrorState } from "@/shared/components/ui/error-state";
import { LoadingState } from "@/shared/components/ui/loading-state";
import { PortfolioLabel } from "@/shared/components/ui/portfolio-label";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { apiTimestamp } from "@/shared/lib/datetime";
import { FIGURE } from "@/shared/lib/figure";
import { CHURN_RISK_PATH } from "@/shared/lib/app-paths";
import { formatDateTime } from "@/shared/lib/format-date-time";
import type { ActiveSubstitution } from "@/shared/lib/portfolio-coverage";

import { useContactRecording } from "../lib/use-contact-recording";
import { churnRiskListQueryOptions } from "../queries/churn-risk-query";
import {
  CHURN_RISK_TITLE,
  LOADING_RISKS,
  SEE_ALL_AT_RISK,
  SELLER_BLOCK_LIST,
  SELLER_BLOCK_TEXT,
  SELLER_RISKS_LOAD_FAILED,
  SEE_FEWER_CASES,
  calculatedAt,
  seeMoreCases,
} from "../types/churn-risk-messages";
import { ContactRecording } from "./contact-recording";
import { ContactState } from "./contact-state";

// The block shows this many clients before "Ver mais" (PM, 11/12).
const SHOWN = 5;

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
  const [expanded, setExpanded] = useState(false);
  const firstHiddenRef = useRef<HTMLAnchorElement>(null);

  const high = list.data?.itens.filter((item) => item.faixa === "ALTO");
  const hidden = high ? Math.max(high.length - SHOWN, 0) : 0;
  const shown = high && !expanded ? high.slice(0, SHOWN) : high;

  // "Ver mais" moves the focus to the first client it revealed.
  useEffect(() => {
    if (expanded) firstHiddenRef.current?.focus();
  }, [expanded]);

  // Before the first calculation, or without a high-risk client, there is
  // nothing to say here (PM review of 09/12), unless the block still shows
  // the message of a contact sent from it.
  if (high?.length === 0 && contact.notice === null) {
    return null;
  }

  let content;
  if (high && shown) {
    content =
      high.length === 0 ? null : (
        <div className="flex flex-col gap-2">
          <ul aria-label={SELLER_BLOCK_LIST} className="flex flex-col divide-y">
            {shown.map((item, index) => (
              <li
                key={item.riscoId}
                className="flex items-center gap-3 py-2 first:pt-0 last:pb-0"
              >
                <Link
                  ref={index === SHOWN ? firstHiddenRef : undefined}
                  to={`/clientes/${item.cliente.id}`}
                  className="min-w-0 shrink truncate font-semibold text-primary underline-offset-4 hover:underline sm:max-w-[40%] sm:shrink-0"
                >
                  {item.cliente.razaoSocial}
                </Link>
                <PortfolioLabel
                  coverages={coverages}
                  codigoVendedor={item.codigoVendedor}
                  className="shrink-0"
                />
                <span
                  title={item.motivoPrincipal}
                  className="hidden min-w-0 flex-1 truncate text-body text-muted sm:block"
                >
                  {item.motivoPrincipal}
                </span>
                <div className="ml-auto shrink-0 text-caption">
                  <ContactState
                    variant="inline"
                    item={item}
                    onRecordContact={contact.start}
                  />
                </div>
              </li>
            ))}
          </ul>
          {hidden > 0 ? (
            <Button
              variant="secondary"
              className="self-start"
              aria-expanded={expanded}
              onClick={() => {
                setExpanded((value) => !value);
              }}
            >
              {expanded ? SEE_FEWER_CASES : seeMoreCases(hidden)}
            </Button>
          ) : null}
        </div>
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
