import {
  QueryClient,
  QueryClientProvider,
  QueryObserver,
} from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { server } from "@/shared/testing/msw/server";

import {
  churnRiskListQueryOptions,
  useRecordChurnRiskContact,
} from "../queries/churn-risk-query";
import {
  API_URL,
  RISCO_ALTO_ID,
  createTestClient,
  currentContact,
  highRisk,
  riskList,
} from "./churn-risk-test-data";

describe("useRecordChurnRiskContact", () => {
  it("keeps the recorded contact when an earlier read of the list answers late", async () => {
    let reads = 0;
    server.use(
      http.get(`${API_URL}/clientes-em-risco`, async () => {
        reads += 1;
        if (reads > 1) {
          // A read started before the contact, answered after it.
          await delay(50);
        }
        return HttpResponse.json(riskList([highRisk()]));
      }),
      http.post(`${API_URL}/clientes-em-risco/:riscoId/contato`, () =>
        HttpResponse.json(highRisk({ contato: currentContact() })),
      ),
    );
    const client = createTestClient();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const options = churnRiskListQueryOptions(client, {}, "all");
    await queryClient.fetchQuery(options);
    // An observer keeps the list active, as the page does.
    const unsubscribe = new QueryObserver(queryClient, options).subscribe(
      () => undefined,
    );
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useRecordChurnRiskContact(client), {
      wrapper,
    });

    void queryClient.refetchQueries({ queryKey: options.queryKey });
    await act(async () => {
      await result.current.mutateAsync({
        riscoId: RISCO_ALTO_ID,
        input: { resultado: "VAI_VOLTAR_A_COMPRAR", proximaAcao: "Ligar." },
      });
    });
    await delay(100);

    await waitFor(() => {
      expect(
        queryClient.getQueryData(options.queryKey)?.itens[0].contato,
      ).toEqual(currentContact());
    });
    unsubscribe();
  });

  it("lets a list still on its first read finish loading after a contact", async () => {
    server.use(
      http.get(`${API_URL}/clientes-em-risco`, async ({ request }) => {
        if (new URL(request.url).searchParams.has("segmento")) {
          // The list of another filter, still on its first read.
          await delay(50);
        }
        return HttpResponse.json(riskList([highRisk()]));
      }),
      http.post(`${API_URL}/clientes-em-risco/:riscoId/contato`, () =>
        HttpResponse.json(highRisk({ contato: currentContact() })),
      ),
    );
    const client = createTestClient();
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const all = churnRiskListQueryOptions(client, {}, "all");
    const bySegment = churnRiskListQueryOptions(
      client,
      { segmento: "Construtora" },
      "all",
    );
    await queryClient.fetchQuery(all);
    const unsubscribeAll = new QueryObserver(queryClient, all).subscribe(
      () => undefined,
    );
    const unsubscribeSegment = new QueryObserver(
      queryClient,
      bySegment,
    ).subscribe(() => undefined);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useRecordChurnRiskContact(client), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({
        riscoId: RISCO_ALTO_ID,
        input: { resultado: "VAI_VOLTAR_A_COMPRAR", proximaAcao: "Ligar." },
      });
    });

    await waitFor(() => {
      expect(queryClient.getQueryData(bySegment.queryKey)).toBeDefined();
    });
    unsubscribeAll();
    unsubscribeSegment();
  });
});
