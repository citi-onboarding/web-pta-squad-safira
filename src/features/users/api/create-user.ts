import type { ApiClient } from "@/shared/lib/api/create-client";

import { userSchema } from "../types/users";
import type { NewUser, User } from "../types/users";

// POST /users (BACK-01). The initial password is typed by the administrator.
export function createUser(client: ApiClient, body: NewUser): Promise<User> {
  return client.request("users", {
    method: "POST",
    body,
    schema: userSchema,
  });
}
