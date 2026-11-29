import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { RouterProvider } from "react-router-dom";

import { createAuthApiClient } from "@/features/auth/api/auth-api-client";
import { AuthApiClientProvider } from "@/features/auth/components/auth-api-client-provider";
import { createQueryClient } from "@/shared/lib/query/create-query-client";

import { router } from "./router";

export function AppProviders() {
  const [queryClient] = useState(createQueryClient);
  // Created when the providers mount, not at module load, so tests can
  // replace `fetch` first.
  const [authApiClient] = useState(createAuthApiClient);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthApiClientProvider client={authApiClient}>
        <RouterProvider router={router} />
      </AuthApiClientProvider>
      {import.meta.env.DEV ? (
        <ReactQueryDevtools initialIsOpen={false} />
      ) : null}
    </QueryClientProvider>
  );
}
