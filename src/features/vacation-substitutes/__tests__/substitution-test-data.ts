import type {
  Substitution,
  SubstitutionSalesperson,
} from "../types/substitutions";

export const patricia: SubstitutionSalesperson = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia",
  codigoVendedor: "Patrícia Lins",
};

export const juliana: SubstitutionSalesperson = {
  id: "1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e",
  nome: "Juliana",
  codigoVendedor: "Juliana Freitas",
};

export const salespeople = [juliana, patricia];

export const inForce: Substitution = {
  id: "9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a",
  vendedor: patricia,
  substituto: juliana,
  inicio: "2026-12-10",
  fim: "2026-12-11",
  situacao: "EM_VIGOR",
  motivoSemEfeito: null,
  criadoEm: "2026-12-10T12:00:00.000Z",
};

export const scheduled: Substitution = {
  id: "8c7b6a5f-4e3d-4c2b-9a1f-0e9d8c7b6a5f",
  // Lost the salesperson code after the substitution was created.
  vendedor: { ...juliana, codigoVendedor: null },
  substituto: patricia,
  inicio: "2027-01-04",
  fim: "2027-01-15",
  situacao: "AGENDADA",
  motivoSemEfeito: null,
  criadoEm: "2026-12-10T12:00:00.000Z",
};

// The substitute was deactivated after the substitution was created.
export const withoutEffect: Substitution = {
  id: "7b6a5f4e-3d2c-4b1a-8f0e-9d8c7b6a5f4e",
  vendedor: patricia,
  substituto: juliana,
  inicio: "2026-12-14",
  fim: "2026-12-18",
  situacao: "SEM_EFEITO",
  motivoSemEfeito: "SUBSTITUTO_INATIVO",
  criadoEm: "2026-12-10T12:00:00.000Z",
};

export function problem(status: 409 | 422, codigo: string) {
  return {
    type: "https://distrilux.dev/problems/x",
    title: status === 409 ? "Conflict" : "Unprocessable Content",
    status,
    detail: "English detail for developers.",
    instance: "/substituicoes",
    requestId: "req-1",
    codigo,
  };
}
