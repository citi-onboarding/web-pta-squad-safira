import type {
  ChurnContactOutcome,
  RecordContactInput,
} from "../types/churn-risk";

// What the person filled in the dialog "Registrar contato" so far.
export type ContactDraft = {
  resultado: ChurnContactOutcome | "";
  proximaAcao: string;
};

export const EMPTY_CONTACT_DRAFT: ContactDraft = {
  resultado: "",
  proximaAcao: "",
};

// The body the API accepts, or null while a field is missing. The next action
// goes without the spaces at its ends; only spaces is no next action.
export function contactInput(draft: ContactDraft): RecordContactInput | null {
  const proximaAcao = draft.proximaAcao.trim();
  if (draft.resultado === "" || proximaAcao === "") {
    return null;
  }
  return { resultado: draft.resultado, proximaAcao };
}
