import { expiredContractMessage } from "@/shared/lib/expired-contract";

import { Banner } from "./banner";

// The one expired contract warning of the portal; nothing without a date.
export function ExpiredContractBanner({ date }: { date: string | null }) {
  return date === null ? null : (
    <Banner tone="info">{expiredContractMessage(date)}</Banner>
  );
}
