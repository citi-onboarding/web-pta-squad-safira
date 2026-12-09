import { useId } from "react";

import { AGENT_NOTE } from "../types/triage-messages";
import type { TriageResult } from "../types/triage";

// What the agent did, in order, in the server's words (US-018, criterion 3).
export function AgentSteps({ steps }: { steps: TriageResult["passos"] }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="text-title-3 font-semibold">
        Passos do agente
      </h2>
      <ol
        aria-label="Passos do agente"
        className="flex list-decimal flex-col gap-1 pl-6 text-body"
      >
        {steps.map((step, index) => (
          <li key={`${String(index)}-${step.acao}`}>{step.detalhe}</li>
        ))}
      </ol>
      <p className="text-caption text-muted">{AGENT_NOTE}</p>
    </section>
  );
}
