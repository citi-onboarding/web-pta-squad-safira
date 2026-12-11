import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useAuthApiClient } from "@/features/auth/components/auth-api-client-context";
import { SubstitutionForm } from "@/features/vacation-substitutes/components/substitution-form";
import { SubstitutionList } from "@/features/vacation-substitutes/components/substitution-list";
import { substitutionListAddress } from "@/features/vacation-substitutes/lib/substitution-list-address";
import { problemCode } from "@/features/vacation-substitutes/lib/substitution-problem";
import {
  substitutionsQueryOptions,
  useEndSubstitution,
} from "@/features/vacation-substitutes/queries/substitutions-query";
import * as text from "@/features/vacation-substitutes/types/substitution-messages";
import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import { RemoteContent } from "@/shared/components/ui/remote-content";
import { ApiError } from "@/shared/lib/api/errors";
import { paginate, parsePage } from "@/shared/lib/paginate";

const SUBSTITUTIONS_PER_PAGE = 25;

// Already ended, or no longer there: the list is read again either way.
function isGone(error: unknown): boolean {
  return (
    problemCode(error) === "SUBSTITUICAO_ENCERRADA" ||
    (error instanceof ApiError && error.status === 404)
  );
}

// The sales manager's vacation substitutions (S3T18).
export function SubstitutionsPage() {
  const client = useAuthApiClient();
  const list = useQuery(substitutionsQueryOptions(client));
  const end = useEndSubstitution(client);
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const pagina = parsePage(searchParams.get("pagina"));
  const navigate = useNavigate();

  // A page past the last shows the last one and moves the address there.
  const paged =
    list.data === undefined
      ? undefined
      : paginate(list.data.itens, pagina, SUBSTITUTIONS_PER_PAGE);
  const moveTo =
    paged !== undefined && paged.page !== pagina ? paged.page : null;
  useEffect(() => {
    if (moveTo !== null) {
      void navigate(substitutionListAddress(moveTo), { replace: true });
    }
  }, [moveTo, navigate]);

  function handleEnd(id: string) {
    setNotice(null);
    end.mutate(id, {
      onSuccess: () => {
        setNotice(text.ENDED);
      },
      onError: (error) => {
        if (isGone(error)) {
          setNotice(text.ALREADY_ENDED);
        }
      },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-2 font-bold">{text.SUBSTITUTIONS_TITLE}</h1>
          <p className="text-body text-muted">{text.SUBSTITUTIONS_TEXT}</p>
        </div>
        <Button
          className="self-start"
          onClick={() => {
            setNotice(null);
            setFormOpen(true);
          }}
        >
          <Plus aria-hidden="true" />
          {text.NAME_SUBSTITUTE}
        </Button>
      </div>
      {notice ? <Banner tone="info">{notice}</Banner> : null}
      <RemoteContent
        data={paged}
        isFetching={list.isFetching}
        isError={list.isError}
        loadingLabel={text.LOADING_SUBSTITUTIONS}
        errorMessage={text.SUBSTITUTIONS_LOAD_FAILED}
        onRetry={() => void list.refetch()}
      >
        {(page) => (
          <SubstitutionList
            page={page}
            hrefForPage={substitutionListAddress}
            endingId={end.isPending ? end.variables : null}
            failedId={end.isError && !isGone(end.error) ? end.variables : null}
            onEnd={handleEnd}
          />
        )}
      </RemoteContent>
      {formOpen ? (
        <SubstitutionForm
          client={client}
          onClose={() => {
            setFormOpen(false);
          }}
          onCreated={() => {
            setNotice(text.SUBSTITUTION_CREATED);
          }}
        />
      ) : null}
    </div>
  );
}
