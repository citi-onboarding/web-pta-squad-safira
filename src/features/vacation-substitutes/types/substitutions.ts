import { z } from "zod";

// The substitution routes (S3T18), copied from openapi.json of
// backend-pta-squad-safira develop, commit 4c309d0 (PRs #71 and #72; the file
// last changed in 373b53d). The list item follows feat/substitutionNoEffect
// (PR #74; openapi.json last changed in 6488bda). Keep in sync with it.

export const substitutionSalespersonSchema = z.object({
  id: z.uuid(),
  nome: z.string(),
  codigoVendedor: z.string(),
});

// Null only if the user lost the salesperson code after the substitution was
// created.
const substitutionPersonSchema = substitutionSalespersonSchema.extend({
  codigoVendedor: z.string().nullable(),
});

export const substitutionSchema = z.object({
  id: z.uuid(),
  vendedor: substitutionPersonSchema,
  substituto: substitutionPersonSchema,
  inicio: z.iso.date(),
  fim: z.iso.date(),
  situacao: z.enum(["EM_VIGOR", "AGENDADA", "SEM_EFEITO"]),
  // Why it gives no coverage; null unless situacao is SEM_EFEITO.
  motivoSemEfeito: z
    .enum([
      "VENDEDOR_INATIVO",
      "VENDEDOR_SEM_CODIGO",
      "VENDEDOR_NAO_E_VENDEDOR",
      "SUBSTITUTO_INATIVO",
      "SUBSTITUTO_NAO_E_VENDEDOR",
    ])
    .nullable(),
  criadoEm: z.iso.datetime({ offset: true }),
});

export const substitutionListSchema = z.object({
  itens: z.array(substitutionSchema),
});

export const substitutionSalespeopleSchema = z.array(
  substitutionSalespersonSchema,
);

// The body of a 409 or 422. The screen reads `codigo`, never `detail`.
export const substitutionProblemSchema = z.object({
  codigo: z.enum([
    "VENDEDOR_INVALIDO",
    "MESMO_VENDEDOR",
    "PERIODO_INVALIDO",
    "SUBSTITUICAO_SOBREPOSTA",
    "SUBSTITUICAO_ENCERRADA",
  ]),
});

export type Substitution = z.infer<typeof substitutionSchema>;
export type SubstitutionSalesperson = z.infer<
  typeof substitutionSalespersonSchema
>;
export type SubstitutionProblemCode = z.infer<
  typeof substitutionProblemSchema
>["codigo"];
export type NewSubstitution = {
  vendedorId: string;
  substitutoId: string;
  inicio: string;
  fim: string;
};
