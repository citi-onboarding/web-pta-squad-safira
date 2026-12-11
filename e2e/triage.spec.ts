import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page, Route } from "@playwright/test";

// FRONT-08: the document triage in a real browser, in both themes and at
// desktop and phone widths. The API is simulated in the page with the shapes
// of the IA-02 and IA-03 contracts (openapi.json, develop 9209252).

const API = "http://localhost:3001";

const SESSION = {
  id: "3f1c2a4e-8b7d-4c6a-9e2f-1a2b3c4d5e6f",
  nome: "Patrícia Lins",
  papel: "VENDEDOR",
};

const TRIAGE_ID = "50000000-0000-4000-8000-000000000001";
const UNREAD_ID = "50000000-0000-4000-8000-000000000002";
const ORDER_ID = "60000000-0000-4000-8000-000000000001";

const JACANA = {
  id: "20000000-0000-4000-8000-000000000001",
  codigoErp: "C9001",
  razaoSocial: "Comercial Jaçanã Ltda",
  cnpj: "11222333000181",
  cidade: "Recife",
  uf: "PE",
  codigoVendedor: "Patrícia Lins",
};

const JACANA_FILHO = {
  id: "20000000-0000-4000-8000-000000000003",
  codigoErp: "C9003",
  razaoSocial: "Jaçanã Filho Materiais Elétricos",
  cnpj: "44555666000199",
  cidade: "Olinda",
  uf: "PE",
  codigoVendedor: "Carlos Souza",
};

const PRODUCTS = {
  cable: {
    id: "70000000-0000-4000-8000-000000000001",
    codigoErp: "P1001",
    descricao: "Cabo flexível 2,5 mm² rolo 100 m",
    unidade: "RL",
    ativo: true,
    precoTabelaCentavos: 28_900,
  },
  socket: {
    id: "70000000-0000-4000-8000-000000000002",
    codigoErp: "P2002",
    descricao: "Tomada 2P+T 10 A branca",
    unidade: "UN",
    ativo: true,
    precoTabelaCentavos: 1_250,
  },
  breaker: {
    id: "70000000-0000-4000-8000-000000000003",
    codigoErp: "P3003",
    descricao: "Disjuntor monopolar 20 A",
    unidade: "UN",
    ativo: true,
    precoTabelaCentavos: 2_390,
  },
};

const STEPS = [
  { acao: "READ_DOCUMENT", detalhe: "O agente leu o PDF enviado." },
  {
    acao: "LOOK_UP_CUSTOMER",
    detalhe: "A busca do cliente pelo nome encontrou 2 clientes.",
  },
  {
    acao: "CLASSIFY_DOCUMENT",
    detalhe: "O documento foi classificado como pedido.",
  },
];

const ORDER_ITEMS = [
  {
    posicao: 0,
    trechos: ["10 UN Tomada 2P+T 10A"],
    produto: PRODUCTS.socket,
    quantidade: 10,
    unidadeNoDocumento: "UN",
    precoNoDocumentoCentavos: null,
    situacao: "CONFERIDO",
    conversaoRolos: null,
  },
  {
    posicao: 1,
    trechos: ["250 m cabo flexível 2,5"],
    produto: PRODUCTS.cable,
    quantidade: null,
    unidadeNoDocumento: "M",
    precoNoDocumentoCentavos: null,
    situacao: "REVISAR_UNIDADE",
    conversaoRolos: { metrosPedidos: 250, metrosPorRolo: 100, rolos: 3 },
  },
  {
    posicao: 2,
    trechos: ["3 UN Disjuntor 20A", "2 UN Disjuntor 20 A"],
    produto: PRODUCTS.breaker,
    quantidade: 5,
    unidadeNoDocumento: "UN",
    precoNoDocumentoCentavos: null,
    situacao: "CONFIRMAR_SOMA",
    conversaoRolos: null,
  },
];

// The order without a CNPJ, before and after the client is chosen.
function orderTriage(chosen: boolean) {
  return {
    id: TRIAGE_ID,
    arquivo: "pedido-jacana.pdf",
    enviadoEm: "2026-12-09T13:00:00.000Z",
    identificacao: "NOME",
    cnpjNoDocumento: null,
    nomeNoDocumento: "Jaçanã",
    cliente: chosen ? { ...JACANA, status: "ATIVO", naCarteira: true } : null,
    candidatos: [JACANA, JACANA_FILHO],
    observacoes: [
      {
        categoria: "PEDIDO_DE_DESCONTO",
        detalhe: "O documento pede 5% de desconto.",
      },
    ],
    alertas: [],
    passos: chosen
      ? [
          ...STEPS,
          {
            acao: "SELECT_CUSTOMER",
            detalhe: "Uma pessoa escolheu o cliente.",
          },
        ]
      : STEPS,
    pedido: {
      itens: ORDER_ITEMS,
      alertas: [],
      totalErpCentavos: 24_450,
      limiteDisponivelCentavos: chosen ? 1_250_000 : null,
      temItemNoCatalogo: true,
    },
    contrato: null,
    situacao: "AGUARDANDO_CONFIRMACAO",
    tipo: "PEDIDO",
    motivo: "O documento lista produtos, quantidades e pede a entrega.",
  };
}

const UNREAD_TRIAGE = {
  id: UNREAD_ID,
  arquivo: "pedido-quatro-paginas.pdf",
  enviadoEm: "2026-12-09T13:05:00.000Z",
  identificacao: "NAO_IDENTIFICADO",
  cnpjNoDocumento: null,
  nomeNoDocumento: null,
  cliente: null,
  candidatos: [],
  observacoes: [],
  alertas: [],
  passos: [
    {
      acao: "DOCUMENT_READ_FAILED",
      detalhe: "O PDF tem mais de 3 páginas e não foi lido.",
    },
  ],
  pedido: null,
  contrato: null,
  situacao: "ERRO",
  tipo: null,
  motivo: null,
};

type Line = { produtoId: string; quantidade: number };

// The order screen's answer for the draft with these lines.
function orderFor(lines: Line[]) {
  const all = Object.values(PRODUCTS);
  const itens = lines.map((line) => {
    const product = all.find((item) => item.id === line.produtoId);
    if (!product) throw new Error("Unknown product.");
    return {
      produtoId: product.id,
      codigoErp: product.codigoErp,
      descricao: product.descricao,
      unidade: product.unidade,
      quantidade: line.quantidade,
      precoUnitarioCentavos: product.precoTabelaCentavos,
      subtotalCentavos: line.quantidade * product.precoTabelaCentavos,
    };
  });
  const totalCentavos = itens.reduce(
    (total, item) => total + item.subtotalCentavos,
    0,
  );
  return {
    id: ORDER_ID,
    numero: 41,
    status: "RASCUNHO",
    cliente: {
      id: JACANA.id,
      codigoErp: JACANA.codigoErp,
      razaoSocial: JACANA.razaoSocial,
      status: "ATIVO",
      contratoVencidoEm: null,
    },
    vendedor: { codigoVendedor: "Patrícia Lins", nome: "Patrícia Lins" },
    criadoPor: { id: SESSION.id, nome: SESSION.nome },
    itens,
    totalCentavos,
    numeroErp: null,
    credito: {
      limiteCreditoCentavos: 2_000_000,
      emAbertoCentavos: 750_000,
      vencidoCentavos: 0,
      pedidosNaoFaturadosCentavos: 0,
      limiteDisponivelCentavos: 1_250_000,
    },
    disponivelAposPedidoCentavos: 1_250_000 - totalCentavos,
    historico: [
      {
        de: null,
        para: "RASCUNHO",
        usuario: { id: SESSION.id, nome: SESSION.nome },
        motivo: null,
        em: "2026-12-09T13:10:00.000Z",
      },
    ],
    criadoEm: "2026-12-09T13:10:00.000Z",
    atualizadoEm: "2026-12-09T13:10:00.000Z",
  };
}

// A one-page PDF, enough for the browser's viewer.
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

// `uploaded` is what the upload answers: the order, or a PDF of four pages.
async function simulateApi(page: Page, uploaded: "order" | "unread" = "order") {
  let chosen = false;
  let lines: Line[] = [];

  await page.route(`${API}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const headers = {
      "Access-Control-Allow-Origin": request.headers()["origin"] ?? "*",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "Date",
      Date: "Wed, 09 Dec 2026 13:00:00 GMT",
    };
    const reply = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });

    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    const path = url.pathname;
    if (path === "/auth/me") {
      await reply(SESSION);
    } else if (path === "/sync/status") {
      await reply({
        ultimaSincronizacaoOk: "2026-12-09T12:00:00.000Z",
        ultimoResultado: "SUCESSO",
      });
    } else if (path === "/triagem" && request.method() === "POST") {
      await reply(
        uploaded === "order" ? orderTriage(false) : UNREAD_TRIAGE,
        201,
      );
    } else if (path === `/triagem/${TRIAGE_ID}`) {
      await reply(orderTriage(chosen));
    } else if (path === `/triagem/${UNREAD_ID}`) {
      await reply(UNREAD_TRIAGE);
    } else if (path.endsWith("/arquivo")) {
      await route.fulfill({
        status: 200,
        headers: { ...headers, "Content-Type": "application/pdf" },
        body: PDF,
      });
    } else if (path === `/triagem/${TRIAGE_ID}/cliente`) {
      chosen = true;
      await reply(orderTriage(true));
    } else if (path === "/pedidos" && request.method() === "POST") {
      await reply(orderFor([]), 201);
    } else if (path === `/pedidos/${ORDER_ID}/itens`) {
      lines = (request.postDataJSON() as { itens: Line[] }).itens;
      await reply(orderFor(lines));
    } else if (path === `/pedidos/${ORDER_ID}`) {
      await reply(orderFor(lines));
    } else if (path === "/produtos") {
      await reply({
        itens: Object.values(PRODUCTS).map((product) => ({
          id: product.id,
          codigoErp: product.codigoErp,
          descricao: product.descricao,
          categoria: "Materiais",
          unidade: product.unidade,
          precoTabelaCentavos: product.precoTabelaCentavos,
        })),
        total: 3,
        pagina: 1,
        tamanhoPagina: 20,
      });
    } else {
      await reply(
        { title: "Not Found", status: 404, detail: "Not found." },
        404,
      );
    }
  });
}

async function upload(page: Page, name: string) {
  await page.getByLabel("Escolher arquivo").setInputFiles({
    name,
    mimeType: "application/pdf",
    buffer: PDF,
  });
  await page.getByRole("button", { name: "Enviar documento" }).click();
}

async function expectNoAccessibilityViolations(page: Page) {
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // The browser's own PDF viewer inside the frame is not the portal's.
    .exclude("iframe")
    .analyze();

  expect(accessibility.violations).toEqual([]);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

  expect(overflow).toBeLessThanOrEqual(0);
}

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
] as const;

const THEMES = ["light", "dark"] as const;

for (const viewport of VIEWPORTS) {
  for (const theme of THEMES) {
    test.describe(`triage, ${viewport.name}, ${theme} theme`, () => {
      test.use({
        viewport: { width: viewport.width, height: viewport.height },
        colorScheme: theme,
      });

      test("the upload page is accessible and fits the width", async ({
        page,
      }) => {
        await simulateApi(page);
        await page.goto("/triagem");

        await expect(
          page.getByRole("heading", {
            level: 1,
            name: "Triagem de documentos",
          }),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });

      test("the order result is accessible and fits the width", async ({
        page,
      }) => {
        await simulateApi(page);
        await page.goto(`/triagem/${TRIAGE_ID}`);

        await expect(
          page.getByText("O agente classificou como Pedido de compra"),
        ).toBeVisible();
        await expect(
          page.getByTitle("Documento pedido-jacana.pdf"),
        ).toBeVisible();
        await expectNoHorizontalScroll(page);
        await expectNoAccessibilityViolations(page);
      });
    });
  }
}

// The document and the result, after scrolling to the end of the result.
async function scrollToEndOfResult(page: Page) {
  await page.goto(`/triagem/${TRIAGE_ID}`);
  const frame = page.getByTitle("Documento pedido-jacana.pdf");
  await expect(frame).toBeVisible();
  const end = page.getByRole("button", { name: "Descartar" });
  await end.scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("heading", { level: 1, name: "Resultado da triagem" }),
  ).not.toBeInViewport();
  return { frame, end };
}

test.describe("triage, document in view, desktop", () => {
  // Short enough for the result to scroll.
  test.use({ viewport: { width: 1440, height: 600 } });

  test("the document stays beside the result while it scrolls", async ({
    page,
  }) => {
    await simulateApi(page);
    const { frame, end } = await scrollToEndOfResult(page);

    await expect(frame).toBeInViewport({ ratio: 1 });
    const frameBox = await frame.boundingBox();
    const endBox = await end.boundingBox();
    expect(frameBox!.x + frameBox!.width).toBeLessThanOrEqual(endBox!.x);
    await expectNoHorizontalScroll(page);
    await expectNoAccessibilityViolations(page);
  });
});

test.describe("triage, document size, tall desktop", () => {
  test.use({ viewport: { width: 1440, height: 1200 } });

  test("the document fills its column and the screen height", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto(`/triagem/${TRIAGE_ID}`);
    const frame = page.getByTitle("Documento pedido-jacana.pdf");
    await expect(frame).toBeVisible();

    const size = await frame.evaluate((element) => ({
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
      column: element.closest(".lg\\:sticky")!.getBoundingClientRect().width,
    }));

    expect(size.width).toBe(size.column);
    // The screen minus the fixed header, the spacing, and the link below.
    expect(size.height).toBe(1200 - 136);
  });
});

test.describe("triage, document in view, phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the document scrolls with the page", async ({ page }) => {
    await simulateApi(page);
    const { frame } = await scrollToEndOfResult(page);

    await expect(frame).not.toBeInViewport();
    await expectNoHorizontalScroll(page);
    await expectNoAccessibilityViolations(page);
  });
});

test.describe("triage, salesperson flow", () => {
  test("Patrícia reviews an order without CNPJ and opens it", async ({
    page,
  }) => {
    await simulateApi(page);
    await page.goto("/triagem");

    await upload(page, "pedido-jacana.pdf");
    await expect(page).toHaveURL(new RegExp(`/triagem/${TRIAGE_ID}$`));
    await expect(
      page.getByText(
        'O documento não tem CNPJ. Ele cita "Jaçanã". Escolha o cliente:',
      ),
    ).toBeVisible();
    for (const step of STEPS) {
      await expect(page.getByText(step.detalhe)).toBeVisible();
    }

    await page
      .getByRole("button", {
        name: "Comercial Jaçanã Ltda · C9001 · Recife/PE",
      })
      .click();
    await expect(
      page.getByText("Escolhido na triagem · carteira de Patrícia Lins"),
    ).toBeVisible();

    await expect(
      page.getByText(
        "Cliente pediu 250 m: 3 rolos de 100 m (arredondado para cima). Avise o cliente.",
      ),
    ).toBeVisible();
    await page
      .getByRole("textbox", { name: "Quantidade de 250 m cabo flexível 2,5" })
      .fill("3");
    await page.getByRole("button", { name: "Confirmo a soma" }).click();
    await page
      .getByRole("button", { name: "Confirmar e montar o pedido" })
      .click();

    await expect(page).toHaveURL(new RegExp(`/pedidos/${ORDER_ID}/editar$`));
    await expect(
      page.getByText("Itens conferidos. Revise o pedido e envie."),
    ).toBeVisible();
    await expect(
      page.getByText("Cabo flexível 2,5 mm² rolo 100 m").first(),
    ).toBeVisible();
  });

  test("a PDF of four pages cannot be read", async ({ page }) => {
    await simulateApi(page, "unread");
    await page.goto("/triagem");

    await upload(page, "pedido-quatro-paginas.pdf");

    await expect(page).toHaveURL(new RegExp(`/triagem/${UNREAD_ID}$`));
    await expect(
      page.getByText("Não foi possível ler este arquivo."),
    ).toBeVisible();
    await expect(
      page.getByText("O PDF tem mais de 3 páginas e não foi lido."),
    ).toBeVisible();
  });
});
