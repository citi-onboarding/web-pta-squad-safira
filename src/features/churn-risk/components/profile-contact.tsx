import { useQuery } from "@tanstack/react-query";

import { Button } from "@/shared/components/ui/button";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { churnRiskListQueryOptions } from "../queries/churn-risk-query";
import type { ChurnRiskScope } from "../types/churn-risk";
import {
  CONTACT_LABEL,
  CONTACT_LOAD_FAILED,
  LOADING_CONTACT,
  TRY_AGAIN,
} from "../types/churn-risk-messages";
import { useContactRecording } from "../lib/use-contact-recording";
import { ContactRecording } from "./contact-recording";
import { ContactState } from "./contact-state";

// The list rarely changes within a minute; a profile opened from the page
// "Clientes em risco", or another profile right after, reuses it (the page
// itself reads it again every time).
const PROFILE_STALE_TIME = 60_000;

type ProfileContactProps = {
  client: ApiClient;
  customerId: string;
  scope: ChurnRiskScope;
  // The profile's band is high or medium: only then the client may be in
  // the list. Kept mounted otherwise, so the message of a refusal and its
  // focus stay after the profile is read again with a low band or no risk.
  listed: boolean;
  // "Registrar contato", for the sales manager and the salesperson.
  canRecord: boolean;
  // A refused contact may mean a new calculation: the profile reads its
  // risk again.
  onRiskChanged?: () => void;
};

// The contact state of one client in its profile. The profile itself carries
// no contact (S3T05 contract), so it comes from the clients at risk list
// without filters, the one the page "Clientes em risco" and the salesperson's
// block keep in the cache, found by the client's id: a segment changed in the
// ERP after the calculation does not hide it. A client outside the list (low
// band, or out of the latest calculation) shows nothing, except the message
// of a contact the API refused, which stays even after the profile is read
// again with a low band or no risk.
export function ProfileContact({
  client,
  customerId,
  scope,
  listed,
  canRecord,
  onRiskChanged,
}: ProfileContactProps) {
  const list = useQuery({
    ...churnRiskListQueryOptions(client, {}, scope),
    staleTime: PROFILE_STALE_TIME,
    enabled: listed,
  });
  const contact = useContactRecording(client, { onRefused: onRiskChanged });
  const item = listed
    ? list.data?.itens.find((candidate) => candidate.cliente.id === customerId)
    : undefined;

  let content;
  if (!listed) {
    content = undefined;
  } else if (item) {
    content = (
      <ContactState
        item={item}
        onRecordContact={canRecord ? contact.start : undefined}
      />
    );
  } else if (list.isError) {
    content = (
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
  } else if (list.data === undefined) {
    content = (
      <p role="status" className="text-body text-muted">
        {LOADING_CONTACT}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2 empty:hidden">
      <ContactRecording recording={contact} />
      {content === undefined ? null : (
        <>
          <h3 className="text-body font-semibold text-foreground">
            {CONTACT_LABEL}
          </h3>
          <div className="text-body">{content}</div>
        </>
      )}
    </div>
  );
}
