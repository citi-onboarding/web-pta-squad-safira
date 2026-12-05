import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SubmissionBanner } from "../components/submission-banner";
import { submissionProblemSchema } from "../types/orders";
import {
  cabo,
  disjuntor,
  line,
  order,
  submissionProblem,
} from "./order-test-data";

describe("unavailable products in the read-only submission banner", () => {
  it.each([
    {
      affected: [cabo],
      copy: "Produto indisponível no ERP.",
      scenario: "one unavailable product",
    },
    {
      affected: [cabo, disjuntor],
      copy: "Produtos indisponíveis no ERP.",
      scenario: "multiple unavailable products",
    },
  ])(
    "lists $scenario without removal or resend instructions",
    ({ affected, copy }) => {
      const refusal = submissionProblemSchema.parse(
        submissionProblem(422, "PRODUTO_INDISPONIVEL", {
          produtos: affected.map((product) => ({
            produto: product.codigoErp,
            descricao: product.descricao,
          })),
        }),
      );

      render(
        <SubmissionBanner
          order={order({ itens: affected.map((product) => line(product, 1)) })}
          outcome={{ kind: "refused", problem: refusal }}
          sending={false}
          tooLong={false}
        />,
      );

      const warning = within(screen.getByRole("alert"));
      expect(warning.getByText(copy, { exact: true })).toBeVisible();
      expect(
        warning.getAllByRole("listitem").map((item) => item.textContent),
      ).toEqual(
        affected.map(
          (product) => `${product.descricao} (${product.codigoErp})`,
        ),
      );
      expect(
        warning.queryByText(/remova|tentar de novo/i),
      ).not.toBeInTheDocument();
      expect(warning.queryByRole("button")).not.toBeInTheDocument();
    },
  );
});
