import type { ApiClient } from "@/shared/lib/api/create-client";

export function createSubstitution(
  client: ApiClient,
  ..._rest: unknown[]
): Promise<never> {
  void client;
  void _rest;
  return Promise.reject(new Error("Not implemented."));
}
