import { useEffect, useState } from "react";

import { TextField } from "@/shared/components/ui/text-field";

type CustomerSearchProps = {
  // The term kept in the page address. When it changes from outside the field
  // (the "Clientes" menu entry, the browser back button), the field follows
  // it and drops a term still waiting for the pause.
  initialValue: string;
  onSearch: (term: string) => void;
  // Pause after the last keystroke before searching.
  delayMs?: number;
};

type Field = {
  value: string;
  // A term typed and not searched yet.
  pending: boolean;
};

export function CustomerSearch({
  initialValue,
  onSearch,
  delayMs = 300,
}: CustomerSearchProps) {
  const [field, setField] = useState<Field>({
    value: initialValue,
    pending: false,
  });

  // The address term changed. When it is not what the field holds, it came
  // from outside the field: follow it. A change of page keeps the term, so a
  // term typed just before it is still searched.
  const [addressTerm, setAddressTerm] = useState(initialValue);
  if (initialValue !== addressTerm) {
    setAddressTerm(initialValue);
    if (initialValue !== field.value) {
      setField({ value: initialValue, pending: false });
    }
  }

  useEffect(() => {
    if (!field.pending) {
      return;
    }

    const timer = setTimeout(() => {
      onSearch(field.value);
      setField((current) =>
        current.value === field.value
          ? { ...current, pending: false }
          : current,
      );
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [field, delayMs, onSearch]);

  return (
    <TextField
      type="search"
      label="Buscar por nome, código ou CNPJ (com ou sem pontuação)"
      value={field.value}
      autoComplete="off"
      onChange={(event) => {
        setField({ value: event.target.value, pending: true });
      }}
    />
  );
}
