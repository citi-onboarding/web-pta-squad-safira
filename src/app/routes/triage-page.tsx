import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { UploadArea } from "@/features/triage/components/upload-area";

// /triagem?cliente=<id>: sends a document to the agent. From a client
// profile the client goes with the file.
export function TriagePage() {
  const client = useAuthApiClient();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // A value that is not a client id counts as no client.
  const indicated = z.uuid().safeParse(params.get("cliente"));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title-2 font-bold">Triagem de documentos</h1>
      <UploadArea
        client={client}
        clienteId={indicated.success ? indicated.data : null}
        onUploaded={(id) => {
          void navigate(`/triagem/${id}`);
        }}
      />
    </div>
  );
}
