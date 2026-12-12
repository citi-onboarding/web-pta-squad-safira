import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { Banner } from "@/shared/components/ui/banner";
import { Button } from "@/shared/components/ui/button";
import { SelectField } from "@/shared/components/ui/select-field";
import { TextField } from "@/shared/components/ui/text-field";
import type { ApiClient } from "@/shared/lib/api/create-client";
import { clientPortfolioQueryOptions } from "@/shared/lib/client-portfolio";
import { CONTRACTS_KEY } from "@/shared/lib/contract-list";
import { NOTICES_KEY } from "@/shared/lib/notices";

import { createContract } from "../api/create-contract";
import {
  initialFormValues,
  MIN_LEAD_DAYS,
  newContractBody,
  parseWholeDays,
  validateContractForm,
} from "../lib/contract-form";
import type {
  ContractField,
  ContractFormErrors,
  ContractFormValues,
  ContractReviewValues,
} from "../lib/contract-form";
import {
  CONTRACT_SAVE_FAILED,
  CONTRACT_SAVE_MESSAGES,
  excerptText,
  leadTimeHint,
} from "../lib/contract-messages";
import { contractSaveProblem } from "../lib/contract-save-problem";
import { noticeDeadlinePreview } from "../lib/notice-deadline-preview";
import { ContractClientField } from "./contract-client-field";

const CONTRACTS_PATH = "/contratos";

const YES_NO = [
  { value: "sim", label: "Sim" },
  { value: "nao", label: "Não" },
] as const;

type ContractReviewFormProps = {
  client: ApiClient;
  initialValues: ContractReviewValues;
  // Handles the confirmed discard where the review was opened (the triage);
  // without it, the discard opens the contract list.
  onDiscard?: () => void;
  // Told once the server accepts the contract, before the list opens: the
  // triage reads its document again.
  onSaved?: () => void;
};

// The review of a contract read from its PDF: the manager checks every
// field, sees the notice deadline the values give, and saves the contract.
// The triage opens it with the values it read (IA-04).
export function ContractReviewForm({
  client,
  initialValues,
  onDiscard,
  onSaved,
}: ContractReviewFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<ContractFormValues>(() =>
    initialFormValues(initialValues),
  );
  const [errors, setErrors] = useState<ContractFormErrors>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  // Counts the refused attempts, so the focus goes to the first wrong field
  // after each one.
  const [refusals, setRefusals] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const discardRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const trechos = initialValues.trechos ?? {};

  const save = useMutation({
    mutationFn: (values: ContractFormValues) =>
      createContract(
        client,
        newContractBody(values, {
          arquivo: initialValues.arquivo,
          documentoId: initialValues.documentoId,
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CONTRACTS_KEY });
      // The dashboard box and the menu count follow the saved contract (E03).
      void queryClient.invalidateQueries({ queryKey: NOTICES_KEY });
      onSaved?.();
      void navigate(CONTRACTS_PATH);
    },
    onError: (error) => {
      const problem = contractSaveProblem(error);
      if (problem === "CONTRATO_JA_CADASTRADO") {
        setErrors({ numero: CONTRACT_SAVE_MESSAGES[problem] });
        setRefusals((count) => count + 1);
      } else if (problem === "FIM_INVALIDO") {
        setErrors({ fim: CONTRACT_SAVE_MESSAGES[problem] });
        setRefusals((count) => count + 1);
      } else if (problem === "CLIENTE_NAO_ENCONTRADO") {
        // The chosen client is gone: the manager chooses one again, from
        // the portfolio read again without it.
        void queryClient.invalidateQueries({
          queryKey: clientPortfolioQueryOptions(client).queryKey,
        });
        setValues((current) => ({ ...current, cliente: null }));
        setErrors({ cliente: "Escolha o cliente." });
        setBanner(CONTRACT_SAVE_MESSAGES[problem]);
        setRefusals((count) => count + 1);
      } else {
        setBanner(
          problem === null
            ? CONTRACT_SAVE_FAILED
            : CONTRACT_SAVE_MESSAGES[problem],
        );
      }
    },
  });

  useEffect(() => {
    if (refusals === 0) {
      return;
    }
    formRef.current
      ?.querySelector<HTMLElement>("[aria-invalid='true']")
      ?.focus();
  }, [refusals]);

  function change<K extends ContractField>(
    field: K,
    value: ContractFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (current[field] === undefined) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBanner(null);
    const found = validateContractForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setRefusals((count) => count + 1);
      return;
    }
    save.mutate(values);
  }

  // The excerpt of the contract a field's value was read from.
  function excerpt(field: ContractField) {
    const text = trechos[field];
    return text === undefined || text.trim() === ""
      ? null
      : { id: `${id}-${field}-excerpt`, text: excerptText(text) };
  }

  function textField(
    field: Exclude<
      ContractField,
      "cliente" | "renovacaoAutomatica" | "temAditivo"
    >,
    label: string,
    options: { numeric?: boolean; placeholder?: string; hint?: string } = {},
  ) {
    const source = excerpt(field);
    const hintId = `${id}-${field}-hint`;
    return (
      <div className="flex flex-col gap-1">
        <TextField
          label={label}
          value={values[field]}
          error={errors[field]}
          inputMode={options.numeric ? "numeric" : undefined}
          placeholder={options.placeholder}
          autoComplete="off"
          aria-describedby={
            [options.hint ? hintId : undefined, source?.id]
              .filter(Boolean)
              .join(" ") || undefined
          }
          onChange={(event) => {
            change(field, event.target.value);
          }}
        />
        {options.hint ? (
          <p id={hintId} className="text-caption text-muted">
            {options.hint}
          </p>
        ) : null}
        {source ? (
          <p id={source.id} className="text-caption text-muted">
            {source.text}
          </p>
        ) : null}
      </div>
    );
  }

  function yesNoField(
    field: "renovacaoAutomatica" | "temAditivo",
    label: string,
  ) {
    const source = excerpt(field);
    return (
      <div className="flex flex-col gap-1">
        <SelectField
          label={label}
          options={YES_NO}
          value={values[field] ? "sim" : "nao"}
          aria-describedby={source?.id}
          onChange={(event) => {
            change(field, event.target.value === "sim");
          }}
        />
        {source ? (
          <p id={source.id} className="text-caption text-muted">
            {source.text}
          </p>
        ) : null}
      </div>
    );
  }

  const deadline = noticeDeadlinePreview(values.fim, values.avisoPrevioDias);
  const leadDays = parseWholeDays(values.antecedenciaAvisoDias);
  const questionId = `${id}-discard-question`;

  return (
    <form
      ref={formRef}
      noValidate
      className="flex flex-col gap-6"
      onSubmit={handleSubmit}
    >
      {banner ? <Banner tone="error">{banner}</Banner> : null}

      <div className="grid gap-4 md:grid-cols-2">
        {textField("numero", "Número do contrato")}
        <ContractClientField
          client={client}
          value={values.cliente}
          error={errors.cliente}
          excerpt={trechos.cliente?.trim() ? trechos.cliente : undefined}
          onChange={(cliente) => {
            change("cliente", cliente);
          }}
        />
        {/* No numeric keypad for the dates: on the phone it has no slash. */}
        {textField("inicio", "Início da vigência", {
          placeholder: "dd/mm/aaaa",
        })}
        {textField("fim", "Fim da vigência", { placeholder: "dd/mm/aaaa" })}
        {textField("avisoPrevioDias", "Aviso prévio (dias)", {
          numeric: true,
        })}
        {textField(
          "antecedenciaAvisoDias",
          "Avisar com antecedência de (dias)",
          {
            numeric: true,
            hint:
              leadDays === null || leadDays < MIN_LEAD_DAYS
                ? undefined
                : leadTimeHint(leadDays),
          },
        )}
        {yesNoField("renovacaoAutomatica", "Renovação automática")}
        {textField("prazoPagamentoDias", "Prazo de pagamento (dias)", {
          numeric: true,
        })}
        {textField("volumeMinimo", "Volume mínimo mensal (R$)", {
          placeholder: "0,00",
        })}
        {yesNoField("temAditivo", "Tem aditivo")}
      </div>

      <div className="flex flex-col gap-1 rounded-tile border border-highlight bg-highlight/40 px-4 py-3">
        {deadline === null ? (
          <p className="text-body font-semibold text-foreground">
            Data limite de aviso calculada: preencha o fim da vigência e o aviso
            prévio.
          </p>
        ) : (
          <>
            <p className="text-body font-semibold text-foreground">
              {`Data limite de aviso calculada: ${deadline}`}
            </p>
            <p className="text-caption text-muted">
              {values.renovacaoAutomatica
                ? "Renovação automática: último dia para avisar que não quer renovar."
                : "Fim da vigência − aviso prévio."}
            </p>
          </>
        )}
      </div>

      {confirmingDiscard ? (
        <div
          role="group"
          aria-labelledby={questionId}
          className="flex flex-col gap-3 rounded-tile border border-foreground px-4 py-3"
        >
          <h2
            id={questionId}
            ref={questionRef}
            tabIndex={-1}
            className="text-body font-semibold text-foreground outline-none"
          >
            Descartar este contrato?
          </h2>
          <p className="text-body text-foreground">
            O que foi conferido não será salvo.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                if (onDiscard) {
                  onDiscard();
                } else {
                  void navigate(CONTRACTS_PATH);
                }
              }}
            >
              Descartar
            </Button>
            <Button
              onClick={() => {
                setConfirmingDiscard(false);
                requestAnimationFrame(() => discardRef.current?.focus());
              }}
            >
              Voltar à conferência
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={save.isPending}>
            Confirmar e salvar contrato
          </Button>
          <Button
            ref={discardRef}
            variant="secondary"
            disabled={save.isPending}
            onClick={() => {
              setConfirmingDiscard(true);
              requestAnimationFrame(() => questionRef.current?.focus());
            }}
          >
            Descartar
          </Button>
        </div>
      )}
    </form>
  );
}
