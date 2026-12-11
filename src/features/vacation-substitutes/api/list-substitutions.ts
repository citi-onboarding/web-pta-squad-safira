import type { ApiClient } from "@/shared/lib/api/create-client";

export function listSubstitutions(client: ApiClient): Promise<never> {
  void client;
  return Promise.reject(new Error("Not implemented."));
}
