import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

// Renders a component of the feature at `path`, with the pages it may lead
// to, so a test can read where the person ended up.
export function renderOrder(ui: ReactNode, path = "/pedidos/editar") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(
    [
      { path, element: ui },
      { path: "/pedidos", element: <p>Página Meus pedidos</p> },
      { path: "/pedidos/:id", element: <p>Página do pedido</p> },
      { path: "/clientes/:id", element: <p>Página do cliente</p> },
    ],
    { initialEntries: [path] },
  );

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return { router, queryClient };
}
