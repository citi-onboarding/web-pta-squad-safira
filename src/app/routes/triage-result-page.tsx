import { useNavigate, useParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { useSession } from "@/features/auth/queries/session-query";
import { ContractReviewForm } from "@/features/contracts/components/contract-review-form";
import { TriageResult } from "@/features/triage/components/triage-result";
import type { ContractReviewProps } from "@/features/triage/components/triage-result";

// /triagem/:id: what the agent concluded, for the person to review. Only
// VENDEDOR and GERENTE reach it (role-access.ts).
export function TriageResultPage() {
  const { id = "" } = useParams();
  const client = useAuthApiClient();
  const navigate = useNavigate();
  const session = useSession();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title-2 font-bold">Resultado da triagem</h1>
      {/* Keyed by id: another triage starts with no review left over. */}
      <TriageResult
        key={id}
        client={client}
        triageId={id}
        role={session.data?.papel === "GERENTE" ? "GERENTE" : "VENDEDOR"}
        onOrderOpened={(orderId, notice) => {
          void navigate(`/pedidos/${orderId}/editar`, {
            state: { aviso: notice },
          });
        }}
        ContractReview={TriageContractReview}
      />
    </div>
  );
}

// The manager checks the agent's contract proposal beside the PDF and saves
// it with the triage's document (IA-04).
function TriageContractReview({
  values,
  onClose,
  onSaved,
}: ContractReviewProps) {
  const client = useAuthApiClient();

  return (
    <ContractReviewForm
      client={client}
      initialValues={values}
      onDiscard={onClose}
      onSaved={onSaved}
    />
  );
}
