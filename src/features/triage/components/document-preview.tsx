import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { LoadingState } from "@/shared/components/ui/loading-state";
import type { ApiClient } from "@/shared/lib/api/create-client";

import { isFileNotKept } from "../lib/triage-problems";
import { triageFileQueryOptions } from "../queries/triage-query";
import { FILE_FAILED, FILE_NOT_KEPT } from "../types/triage-messages";

type DocumentPreviewProps = {
  client: ApiClient;
  triageId: string;
  fileName: string;
};

// The PDF beside the result. The API forbids framing it from another origin,
// so the page reads it with the session and shows a local blob: copy. The
// copy is made for the frame and the link and released when the file changes
// or the page closes.
export function DocumentPreview({
  client,
  triageId,
  fileName,
}: DocumentPreviewProps) {
  const file = useQuery(triageFileQueryOptions(client, triageId));
  const frameRef = useRef<HTMLIFrameElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (file.data === undefined) {
      return;
    }
    const objectUrl = URL.createObjectURL(file.data);
    if (frameRef.current) {
      // Asks the browser's viewer to fit the page to the frame's width.
      frameRef.current.src = `${objectUrl}#view=FitH`;
    }
    if (linkRef.current) {
      linkRef.current.href = objectUrl;
    }
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file.data]);

  if (file.isError) {
    return (
      <p className="rounded-tile border border-dashed border-muted px-4 py-8 text-center text-body text-muted">
        {isFileNotKept(file.error) ? FILE_NOT_KEPT : FILE_FAILED}
      </p>
    );
  }
  if (file.data === undefined) {
    return <LoadingState label="Carregando o documento…" />;
  }
  return (
    <div className="flex flex-col gap-2">
      <iframe
        ref={frameRef}
        title={`Documento ${fileName}`}
        className="h-[32rem] w-full rounded-tile border bg-surface lg:h-[calc(100dvh-8.5rem)]"
      />
      <a
        ref={linkRef}
        target="_blank"
        rel="noopener noreferrer"
        className="self-start font-semibold text-primary underline underline-offset-4 hover:no-underline"
      >
        Abrir o PDF
      </a>
    </div>
  );
}
