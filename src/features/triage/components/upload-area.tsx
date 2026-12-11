import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileUp } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { DragEvent } from "react";
import { Link } from "react-router-dom";

import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { cn } from "@/shared/lib/cn";

import { uploadDocument } from "../api/upload-document";
import { uploadProblem } from "../lib/triage-problems";
import { uploadFileProblem } from "../lib/upload-file";
import { triageQueryOptions } from "../queries/triage-query";
import {
  AGENT_UNAVAILABLE,
  PAGE_TEXT,
  READING,
  UPLOAD_CLIENT_NOT_FOUND,
  UPLOAD_FAILED,
  UPLOAD_LIMITS,
} from "../types/triage-messages";

type UploadAreaProps = {
  client: ApiClient;
  // The client of the profile the page was opened from, sent with the file.
  clienteId: string | null;
  onUploaded: (triageId: string) => void;
};

// Sends a document to the agent. The page checks the type and the size
// first; the server decides everything else (ADR 0004).
export function UploadArea({ client, clienteId, onUploaded }: UploadAreaProps) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: (arquivo: File) =>
      uploadDocument(client, { arquivo, clienteId }),
    onSuccess: (result) => {
      queryClient.setQueryData(
        triageQueryOptions(client, result.id).queryKey,
        result,
      );
    },
  });

  // "Enviar sem cliente" keeps the file and drops the old refusal.
  const { reset } = upload;
  useEffect(() => {
    reset();
  }, [clienteId, reset]);

  function choose(chosen: File | undefined) {
    if (chosen === undefined) {
      return;
    }
    upload.reset();
    const problem = uploadFileProblem(chosen);
    setRefusal(problem);
    setFile(problem === null ? chosen : null);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!upload.isPending) {
      choose(event.dataTransfer.files[0]);
    }
  }

  const failure = upload.isError ? uploadProblem(upload.error) : null;

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <p className="text-body text-muted">{PAGE_TEXT}</p>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center gap-3 rounded-tile border border-dashed border-muted bg-surface px-4 py-8 text-center focus-within:border-primary",
          dragging && "border-primary bg-highlight/40",
        )}
      >
        <FileUp aria-hidden="true" className="size-8 text-muted" />
        <p className="text-body font-semibold text-foreground">
          Arraste o PDF para cá ou
        </p>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="application/pdf,.pdf"
          className="peer sr-only"
          aria-describedby={hintId}
          disabled={upload.isPending}
          onChange={(event) => {
            choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <label
          htmlFor={inputId}
          className="inline-flex h-11 cursor-pointer items-center rounded-tile border border-primary px-5 text-body font-semibold text-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:cursor-not-allowed peer-disabled:opacity-60 dark:border-foreground dark:text-foreground"
        >
          Escolher arquivo
        </label>
        <p id={hintId} className="text-caption text-muted">
          {UPLOAD_LIMITS}
        </p>
      </div>

      {refusal ? <Banner tone="error">{refusal}</Banner> : null}

      {file ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-0 text-body font-semibold break-words text-foreground">
            {file.name}
          </p>
          <Button
            loading={upload.isPending}
            onClick={() => {
              // Given here, not in useMutation, so leaving the page during
              // the upload does not pull the person back to the result.
              upload.mutate(file, {
                onSuccess: (result) => {
                  onUploaded(result.id);
                },
              });
            }}
          >
            Enviar documento
          </Button>
          <Button
            variant="secondary"
            disabled={upload.isPending}
            onClick={() => {
              upload.reset();
              setFile(null);
              inputRef.current?.focus();
            }}
          >
            Remover arquivo
          </Button>
        </div>
      ) : null}

      {upload.isPending ? (
        <p role="status" className="text-body text-foreground">
          {READING}
        </p>
      ) : null}

      {upload.isError ? (
        <Banner tone="error">
          {failure === "IA_INDISPONIVEL" ? (
            AGENT_UNAVAILABLE
          ) : failure === "CLIENTE_NAO_ENCONTRADO" ? (
            <span className="flex flex-col gap-1">
              <span>{UPLOAD_CLIENT_NOT_FOUND}</span>
              <Link
                to="/triagem"
                className="font-semibold underline underline-offset-4"
              >
                Enviar sem cliente
              </Link>
            </span>
          ) : (
            UPLOAD_FAILED
          )}
        </Banner>
      ) : null}
    </div>
  );
}
