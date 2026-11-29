import type { ApiClient } from "@/shared/lib/api/create-client";
import { ApiError } from "@/shared/lib/api/errors";

import { customerProfileSchema } from "../types/customer";
import type { CustomerProfile } from "../types/customer";

// A client outside the user's portfolio answers 404, like a missing one
// (RN-08), and an address without a valid id answers 400: for the screen all
// of them are "not found", a normal answer.
export async function getCustomer(
  client: ApiClient,
  id: string,
): Promise<CustomerProfile | null> {
  try {
    return await client.request(`clientes/${encodeURIComponent(id)}`, {
      schema: customerProfileSchema,
    });
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 400)
    ) {
      return null;
    }

    throw error;
  }
}
