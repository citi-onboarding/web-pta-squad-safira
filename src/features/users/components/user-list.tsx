import { Button } from "@/shared/components/ui/button";
import { ROLE_LABELS } from "@/shared/lib/role-labels";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmptyState } from "@/shared/components/ui/empty-state";
import { Pagination } from "@/shared/components/ui/pagination";
import { StatusChip } from "@/shared/components/ui/status-chip";
import type { Paged } from "@/shared/lib/paginate";

import {
  NO_ERP_SALESPERSON,
  NO_USER_YET,
  RESET_PASSWORD,
  USERS_CAPTION,
  editUserLabel,
  resetPasswordLabel,
} from "../types/user-messages";
import type { User } from "../types/users";

type UserListProps = {
  // One page of the users, split in the browser.
  page: Paged<User>;
  hrefForPage: (page: number) => string;
  onEdit: (user: User) => void;
  onResetPassword: (user: User) => void;
};

export function UserList({
  page,
  hrefForPage,
  onEdit,
  onResetPassword,
}: UserListProps) {
  if (page.total === 0) {
    return <EmptyState message={NO_USER_YET} />;
  }

  const columns: DataTableColumn<User>[] = [
    { key: "nome", header: "Nome", cell: (user) => user.nome },
    { key: "email", header: "E-mail", cell: (user) => user.email },
    { key: "papel", header: "Papel", cell: (user) => ROLE_LABELS[user.papel] },
    {
      key: "vendedor",
      header: "Vendedor no ERP",
      cell: (user) => user.codigoVendedor ?? NO_ERP_SALESPERSON,
    },
    {
      key: "situacao",
      header: "Situação",
      cell: (user) => <StatusChip status={user.ativo ? "ATIVO" : "INATIVO"} />,
    },
    {
      key: "acoes",
      header: "Ações",
      cell: (user) => (
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <Button
            variant="text"
            aria-label={editUserLabel(user.nome)}
            onClick={() => {
              onEdit(user);
            }}
          >
            Editar
          </Button>
          <Button
            variant="text"
            aria-label={resetPasswordLabel(user.nome)}
            onClick={() => {
              onResetPassword(user);
            }}
          >
            {RESET_PASSWORD}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        caption={USERS_CAPTION}
        columns={columns}
        rows={page.items}
        getRowKey={(user) => user.id}
      />
      <Pagination
        page={page.page}
        pageCount={page.pageCount}
        hrefFor={hrefForPage}
      />
    </div>
  );
}
