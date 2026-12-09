import type { ApiClient } from "@/shared/lib/api/create-client";

import { userSchema } from "../types/users";
import type { User, UserChanges } from "../types/users";

// PATCH /users/{id} (BACK-01): name, role, situation, and ERP salesperson.
export function updateUser(
  client: ApiClient,
  id: string,
  changes: UserChanges,
): Promise<User> {
  return client.request(`users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: changes,
    schema: userSchema,
  });
}
