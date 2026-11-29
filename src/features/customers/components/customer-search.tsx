import { useEffect, useRef, useState } from "react";

import { TextField } from "@/shared/components/ui/text-field";

type CustomerSearchProps = {
  // The term kept in the page address.
  initialValue: string;
  onSearch: (term: string) => void;
  // Pause after the last keystroke before searching.
  delayMs?: number;
};

export function CustomerSearch({
  initialValue,
  onSearch,
  delayMs = 300,
}: CustomerSearchProps) {
  const [value, setValue] = useState(initialValue);
  const typed = useRef(false);

  useEffect(() => {
    // The first value comes from the address: it was already searched.
    if (!typed.current) {
      return;
    }

    const timer = setTimeout(() => {
      onSearch(value);
    }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delayMs, onSearch]);

  return (
    <TextField
      type="search"
      label="Buscar por nome, código ou CNPJ (com ou sem pontuação)"
      value={value}
      autoComplete="off"
      onChange={(event) => {
        typed.current = true;
        setValue(event.target.value);
      }}
    />
  );
}
