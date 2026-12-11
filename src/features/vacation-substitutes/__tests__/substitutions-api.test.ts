import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { createApiClient } from "@/shared/lib/api/create-client";
import { ApiContractError } from "@/shared/lib/api/errors";
import { server } from "@/shared/testing/msw/server";

import { createSubstitution } from "../api/create-substitution";
import { endSubstitution } from "../api/end-substitution";
import { listSubstitutionSalespeople } from "../api/list-substitution-salespeople";
import { listSubstitutions } from "../api/list-substitutions";
import {
  inForce,
  juliana,
  patricia,
  salespeople,
  scheduled,
} from "./substitution-test-data";

const API = "http://api.test";
const client = () => createApiClient({ baseUrl: API });

describe("substitution requests", () => {
  it("reads the list, with a person who lost the code", async () => {
    server.use(
      http.get(`${API}/substituicoes`, () =>
        HttpResponse.json({ itens: [inForce, scheduled] }),
      ),
    );

    await expect(listSubstitutions(client())).resolves.toEqual({
      itens: [inForce, scheduled],
    });
  });

  it("reads a substitution without effect with its reason", async () => {
    const withoutEffect = {
      ...inForce,
      situacao: "SEM_EFEITO",
      motivoSemEfeito: "SUBSTITUTO_INATIVO",
    };
    server.use(
      http.get(`${API}/substituicoes`, () =>
        HttpResponse.json({ itens: [withoutEffect] }),
      ),
    );

    await expect(listSubstitutions(client())).resolves.toEqual({
      itens: [withoutEffect],
    });
  });

  it.each([
    ["an unknown situation", { situacao: "OUTRA" }],
    ["an unknown reason", { motivoSemEfeito: "OUTRO" }],
    ["no motivoSemEfeito", { motivoSemEfeito: undefined }],
  ])("rejects a list with %s", async (_, change) => {
    server.use(
      http.get(`${API}/substituicoes`, () =>
        HttpResponse.json({ itens: [{ ...inForce, ...change }] }),
      ),
    );

    await expect(listSubstitutions(client())).rejects.toBeInstanceOf(
      ApiContractError,
    );
  });

  it("reads the salespeople", async () => {
    server.use(
      http.get(`${API}/substituicoes/vendedores`, () =>
        HttpResponse.json(salespeople),
      ),
    );

    await expect(listSubstitutionSalespeople(client())).resolves.toEqual(
      salespeople,
    );
  });

  it("creates with the four fields of the contract", async () => {
    let sent: unknown;
    server.use(
      http.post(`${API}/substituicoes`, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(inForce, { status: 201 });
      }),
    );
    const body = {
      vendedorId: patricia.id,
      substitutoId: juliana.id,
      inicio: "2026-12-10",
      fim: "2026-12-11",
    };

    await expect(createSubstitution(client(), body)).resolves.toEqual(inForce);
    expect(sent).toEqual(body);
  });

  it("ends a substitution", async () => {
    let path = "";
    server.use(
      http.post(`${API}/substituicoes/:id/encerrar`, ({ request }) => {
        path = new URL(request.url).pathname;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(
      endSubstitution(client(), inForce.id),
    ).resolves.toBeUndefined();
    expect(path).toBe(`/substituicoes/${inForce.id}/encerrar`);
  });
});
