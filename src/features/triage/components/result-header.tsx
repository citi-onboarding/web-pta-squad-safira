import { TYPE_NAMES } from "../types/triage-messages";
import type { TriageResult } from "../types/triage";

// The file and what the agent concluded about it, with its reason. An
// unread document has no conclusion.
export function ResultHeader({ result }: { result: TriageResult }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-caption break-words text-muted">{result.arquivo}</p>
      {result.tipo === null ? null : (
        <>
          <p className="text-title-3 font-semibold">
            {`O agente classificou como ${TYPE_NAMES[result.tipo]}`}
          </p>
          <p className="text-body">{result.motivo}</p>
        </>
      )}
    </div>
  );
}
