import { Banner } from "@/shared/components/ui/banner";

import { alertTone } from "../lib/triage-problems";

type AlertBannersProps = {
  alerts: readonly { categoria: string; detalhe: string }[];
};

export function AlertBanners({ alerts }: AlertBannersProps) {
  return alerts.map((alert, index) => (
    <Banner
      key={`${String(index)}-${alert.categoria}`}
      tone={alertTone(alert.categoria)}
    >
      {alert.detalhe}
    </Banner>
  ));
}
