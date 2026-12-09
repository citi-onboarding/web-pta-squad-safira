import { useId } from "react";

import {
  INSTRUCTION_WARNING,
  READ_ONLY_CONDITION,
} from "../types/triage-messages";
import type { TriageObservation } from "../types/triage";

const CONDITIONS = new Set([
  "PEDIDO_DE_DESCONTO",
  "CONDICAO_DE_PAGAMENTO_SOLICITADA",
]);

// What the model noticed in the document. Its text comes from the document,
// so it is shown as plain text and never followed (RN-10).
export function Notes({
  observations,
}: {
  observations: readonly TriageObservation[];
}) {
  const headingId = useId();
  if (observations.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="text-title-3 font-semibold">
        Observações do agente
      </h2>
      <ul className="flex flex-col gap-3">
        {observations.map((observation, index) => (
          <li
            key={`${String(index)}-${observation.categoria}`}
            className="flex flex-col gap-1 rounded-tile border px-4 py-3"
          >
            {observation.categoria === "INSTRUCAO_NO_DOCUMENTO" ? (
              <>
                <p className="text-body font-semibold">{INSTRUCTION_WARNING}</p>
                <blockquote className="border-l-2 border-muted pl-3 text-body break-words whitespace-pre-wrap text-muted">
                  {observation.detalhe}
                </blockquote>
              </>
            ) : (
              <>
                <p className="text-body break-words whitespace-pre-wrap">
                  {observation.detalhe}
                </p>
                {CONDITIONS.has(observation.categoria) ? (
                  <p className="text-caption text-muted">
                    {READ_ONLY_CONDITION}
                  </p>
                ) : null}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
