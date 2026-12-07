import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import type { ApiClient } from "@/shared/lib/api/create-client";

import {
  churnRiskListQueryOptions,
  useRecordChurnRiskContact,
} from "../queries/churn-risk-query";
import type { ChurnRiskListItem, ChurnRiskScope } from "../types/churn-risk";
import {
  CONTACT_LABEL,
  CONTACT_LOAD_FAILED,
  LOADING_CONTACT,
  TRY_AGAIN,
  contactNotice,
} from "../types/churn-risk-messages";
import { ContactDialog } from "./contact-dialog";
import { ContactState } from "./contact-state";

type ProfileContactProps = {
  client: ApiClient;
  customerId: string;
  // The client's segment narrows the list the profile reads.
  segmento: string;
  scope: ChurnRiskScope;
  // "Marcar contato", for the sales manager only.
  canRecord: boolean;
};

// The contact state of one client in its profile. The profile itself carries
// no contact (S3T05 contract), so it comes from the clients at risk list,
// the same one the page "Clientes em risco" shows. A client outside the list
// (low band, or out of the latest calculation) shows nothing.
export function ProfileContact({
  client,
  customerId,
  segmento,
  scope,
  canRecord,
}: ProfileContactProps) {
  const list = useQuery(churnRiskListQueryOptions(client, { segmento }, scope));
  const recordContact = useRecordChurnRiskContact(client);
  const [confirming, setConfirming] = useState<ChurnRiskListItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function handleConfirm(item: ChurnRiskListItem) {
    const company = item.cliente.razaoSocial;
    recordContact.mutate(item.riscoId, {
      onSuccess: (result) => {
        setConfirming(null);
        setNotice(contactNotice(result.kind, company));
      },
    });
  }

  let content;
  if (list.data === undefined) {
    content = list.isFetching ? (
      <p role="status" className="text-body text-muted">
        {LOADING_CONTACT}
      </p>
    ) : (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-body text-muted">{CONTACT_LOAD_FAILED}</p>
        <Button
          variant="secondary"
          className="h-10 px-3"
          onClick={() => void list.refetch()}
        >
          {TRY_AGAIN}
        </Button>
      </div>
    );
  } else {
    const item = list.data.itens.find(
      (candidate) => candidate.cliente.id === customerId,
    );
    if (!item) {
      return null;
    }
    content = (
      <ContactState
        item={item}
        onRecordContact={
          canRecord
            ? (chosen) => {
                recordContact.reset();
                setConfirming(chosen);
              }
            : undefined
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {notice ? <Banner tone="info">{notice}</Banner> : null}
      <h3 className="text-body font-semibold text-foreground">
        {CONTACT_LABEL}
      </h3>
      <div className="text-body">{content}</div>
      {canRecord ? (
        <ContactDialog
          item={confirming}
          recording={recordContact.isPending}
          failed={recordContact.isError}
          onCancel={() => {
            setConfirming(null);
          }}
          onConfirm={handleConfirm}
        />
      ) : null}
    </div>
  );
}
