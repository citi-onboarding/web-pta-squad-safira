import { expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { getOrders } from "../api/get-orders";

it("requests orders through the injected API client", async () => {
  const request = vi.fn().mockResolvedValue({ id: "1", name: "Orders" });
  const client = { request } as unknown as ApiClient;

  await expect(getOrders(client)).resolves.toMatchObject({ id: "1" });
  expect(request).toHaveBeenCalledWith("orders", expect.any(Object));
});
