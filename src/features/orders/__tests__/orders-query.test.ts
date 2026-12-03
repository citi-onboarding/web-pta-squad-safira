import { expect, it, vi } from "vitest";

import type { ApiClient } from "@/shared/lib/api/create-client";

import { ordersQueryOptions } from "../queries/orders-query";

it("creates query options for orders", async () => {
  const request = vi.fn().mockResolvedValue({ id: "1", name: "Orders" });
  const options = ordersQueryOptions({ request } as unknown as ApiClient);

  expect(options.queryKey).toEqual(["orders"]);
  await expect(options.queryFn?.({} as never)).resolves.toMatchObject({
    id: "1",
  });
});
