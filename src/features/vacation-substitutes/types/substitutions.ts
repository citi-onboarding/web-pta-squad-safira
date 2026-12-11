import { z } from "zod";

// The substitution routes (S3T18), copied from openapi.json of
// backend-pta-squad-safira develop (PRs #71, #72, and #74, which added
// SEM_EFEITO and motivoSemEfeito). Keep in sync with it.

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
  // Null unless situacao is SEM_EFEITO. VENDEDOR is the covered salesperson.
  motivoSemEfeito: z
    .enum([
      "VENDEDOR_INATIVO",
      "VENDEDOR_NAO_E_VENDEDOR",
      "VENDEDOR_SEM_CODIGO",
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
export type NoEffectReason = NonNullable<Substitution["motivoSemEfeito"]>;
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
