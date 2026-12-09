import { describe, expect, it } from "vitest";

import { userChangesBody, type UserFormValues } from "../lib/user-form";
import { seller, user } from "./user-test-data";

// A manager who still holds an ERP salesperson name, as the users list shows
// it ("ocupado por Bruna Dias (Gerente)").
const linkedManager = user({
  nome: "Bruna Dias",
  papel: "GERENTE",
  codigoVendedor: "Bruna Dias",
});

function valuesOf(
  edited: typeof seller,
  overrides: Partial<UserFormValues> = {},
): UserFormValues {
  return {
    nome: edited.nome,
    email: edited.email,
    papel: edited.papel,
    senha: "",
    codigoVendedor: edited.codigoVendedor ?? "",
    ativo: edited.ativo,
    ...overrides,
  };
}

describe("userChangesBody", () => {
  it("keeps the ERP salesperson of a linked manager who is only renamed", () => {
    expect(
      userChangesBody(
        linkedManager,
        valuesOf(linkedManager, { nome: "Bruna Dias Souza" }),
      ),
    ).toEqual({ nome: "Bruna Dias Souza" });
  });

  it("frees the ERP salesperson when a salesperson moves to another role", () => {
    expect(
      userChangesBody(seller, valuesOf(seller, { papel: "GERENTE" })),
    ).toEqual({ papel: "GERENTE", codigoVendedor: null });
  });

  it("sends the new ERP salesperson of a salesperson", () => {
    expect(
      userChangesBody(
        seller,
        valuesOf(seller, { codigoVendedor: "Juliana Freitas" }),
      ),
    ).toEqual({ codigoVendedor: "Juliana Freitas" });
  });
});
