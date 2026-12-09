import type { ApiClient } from "@/shared/lib/api/create-client";

import { usersSchema } from "../types/users";
import type { User } from "../types/users";

// GET /users (BACK-01): every user at once, for the administrator.
export function listUsers(client: ApiClient): Promise<User[]> {
  return client.request("users", { schema: usersSchema });
}
