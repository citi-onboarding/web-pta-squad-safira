import { createBrowserRouter, Navigate } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { AuthRoot } from "@/features/auth/components/auth-root";
import { ProtectedRoute } from "@/features/auth/components/protected-route";
import { RoleHomeRedirect } from "@/features/auth/components/role-home-redirect";
import { RoleRoute } from "@/features/auth/components/role-route";
import { CHURN_RISK_PATH } from "@/shared/lib/app-paths";

import { AppShell } from "./layout/app-shell";
import { ChurnRiskPage } from "./routes/churn-risk-page";
import { ContractsPage } from "./routes/contracts-page";
import { CustomerPage } from "./routes/customer-page";
import { CustomersPage } from "./routes/customers-page";
import { EditOrderPage } from "./routes/edit-order-page";
import { LoginPage } from "./routes/login-page";
import { MyOrdersPage } from "./routes/my-orders-page";
import { NewOrderPage } from "./routes/new-order-page";
import { NotFoundPage } from "./routes/not-found-page";
import { OrderPage } from "./routes/order-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { SalesDashboardPage } from "./routes/sales-dashboard-page";
import { SubstitutionsPage } from "./routes/substitutions-page";
import { SyncPage } from "./routes/sync-page";
import { TriagePage } from "./routes/triage-page";
import { TriageResultPage } from "./routes/triage-result-page";
import { UsersPage } from "./routes/users-page";

export const routes: RouteObject[] = [
  {
    element: <AuthRoot />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: "/entrar", element: <LoginPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "/", element: <RoleHomeRedirect /> },
          // The finance queue returns with US-008 (docs/extra.md, E07); until
          // then a saved link goes to the initial page of the role.
          { path: "/fila", element: <Navigate to="/" replace /> },
          {
            element: <AppShell />,
            children: [
              {
                element: <RoleRoute />,
                children: [
                  { path: "/clientes", element: <CustomersPage /> },
                  { path: "/clientes/:id", element: <CustomerPage /> },
                  {
                    path: CHURN_RISK_PATH,
                    element: <ChurnRiskPage />,
                  },
                  { path: "/pedidos", element: <MyOrdersPage /> },
                  { path: "/pedidos/novo", element: <NewOrderPage /> },
                  {
                    path: "/pedidos/:id/editar",
                    element: <EditOrderPage />,
                  },
                  { path: "/pedidos/:id", element: <OrderPage /> },
                  { path: "/triagem", element: <TriagePage /> },
                  { path: "/triagem/:id", element: <TriageResultPage /> },
                  { path: "/painel", element: <SalesDashboardPage /> },
                  { path: "/contratos", element: <ContractsPage /> },
                  { path: "/usuarios", element: <UsersPage /> },
                  { path: "/sync", element: <SyncPage /> },
                  {
                    path: "/substituicoes",
                    element: <SubstitutionsPage />,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
];

export const router = createBrowserRouter(routes);
