import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

import { describe, expect, it } from "vitest";

/**
 * The portal added to an iPhone Home Screen shows the DistriLux logo on
 * Marinho instead of a generic icon (change update-design-tokens).
 */

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const MARINHO = [0x0e, 0x2a, 0x5c] as const;
// The logo is 112 px wide, so it keeps the ½X clear space: 34 px on each side
// of the 180 px square, at least 24 px required (DESIGN.md, Logo).
const LOGO_WIDTH = 112;
const MINIMUM_CLEAR_SPACE = 24;

type Png = {
  width: number;
  height: number;
  colorType: number;
  /** RGBA of a pixel. */
  pixel: (x: number, y: number) => [number, number, number, number];
};

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  return toUp <= toUpLeft ? up : upLeft;
}

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG. */
function readPng(file: string): Png {
  const bytes = fs.readFileSync(file);
  const data: Buffer[] = [];
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;

  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const body = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      colorType = body[9] ?? 0;
      if (body[8] !== 8 || body[12] !== 0) {
        throw new Error("The icon must be an 8-bit, non-interlaced PNG.");
      }
      if (colorType !== 2 && colorType !== 6) {
        throw new Error("The icon must be an RGB or RGBA PNG.");
      }
    }
    if (type === "IDAT") data.push(body);
    offset += 12 + length;
  }

  const channels = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(data));
  const pixels = Buffer.alloc(stride * height);

  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x += 1) {
      const value = raw[y * (stride + 1) + 1 + x] ?? 0;
      const left = x >= channels ? (pixels[y * stride + x - channels] ?? 0) : 0;
      const up = y > 0 ? (pixels[(y - 1) * stride + x] ?? 0) : 0;
      const upLeft =
        y > 0 && x >= channels
          ? (pixels[(y - 1) * stride + x - channels] ?? 0)
          : 0;
      const predictor = [
        0,
        left,
        up,
        Math.floor((left + up) / 2),
        paeth(left, up, upLeft),
      ][filter ?? 0];
      if (predictor === undefined) throw new Error(`Unknown filter ${filter}`);
      pixels[y * stride + x] = (value + predictor) & 0xff;
    }
  }

  return {
    width,
    height,
    colorType,
    pixel: (x, y) => {
      const start = y * stride + x * channels;
      return [
        pixels[start] ?? 0,
        pixels[start + 1] ?? 0,
        pixels[start + 2] ?? 0,
        channels === 4 ? (pixels[start + 3] ?? 0) : 255,
      ];
    },
  };
}

function isMarinho([red, green, blue, alpha]: number[]): boolean {
  return (
    alpha === 255 &&
    red === MARINHO[0] &&
    green === MARINHO[1] &&
    blue === MARINHO[2]
  );
}

/** The box around every pixel that is not the Marinho background. */
function logoBox(icon: Png) {
  let left = icon.width;
  let right = -1;
  let top = icon.height;
  let bottom = -1;

  for (let y = 0; y < icon.height; y += 1) {
    for (let x = 0; x < icon.width; x += 1) {
      if (!isMarinho(icon.pixel(x, y))) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }

  return { left, right, top, bottom };
}

function linkAttributes(page: string, rel: string) {
  for (const [tag] of page.matchAll(/<link\b[^>]*>/g)) {
    const attributes = Object.fromEntries(
      [...tag.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)].map(([, name, value]) => [
        name,
        value,
      ]),
    );
    if (attributes.rel === rel) return attributes;
  }
  return undefined;
}

describe("Home Screen icon", () => {
  const iconFile = path.join(repositoryRoot, "public/apple-touch-icon.png");

  it("is declared in the portal page", () => {
    const page = fs.readFileSync(
      path.join(repositoryRoot, "index.html"),
      "utf8",
    );

    expect(linkAttributes(page, "apple-touch-icon")?.href).toBe(
      "/apple-touch-icon.png",
    );
  });

  it("is a 180 × 180 Marinho square", () => {
    const icon = readPng(iconFile);

    expect([icon.width, icon.height]).toEqual([180, 180]);
    for (const [x, y] of [
      [0, 0],
      [179, 0],
      [0, 179],
      [179, 179],
    ] as const) {
      expect(isMarinho(icon.pixel(x, y))).toBe(true);
    }
  });

  it("shows the logo 112 px wide, keeping the ½X clear space", () => {
    const icon = readPng(iconFile);
    const box = logoBox(icon);

    expect(box.right).toBeGreaterThan(box.left);
    expect(box.right - box.left + 1).toBeLessThanOrEqual(LOGO_WIDTH);
    expect(box.right - box.left + 1).toBeGreaterThan(LOGO_WIDTH - 4);
    expect(box.left).toBeGreaterThanOrEqual(MINIMUM_CLEAR_SPACE);
    expect(box.top).toBeGreaterThanOrEqual(MINIMUM_CLEAR_SPACE);
    expect(icon.width - 1 - box.right).toBeGreaterThanOrEqual(
      MINIMUM_CLEAR_SPACE,
    );
    expect(icon.height - 1 - box.bottom).toBeGreaterThanOrEqual(
      MINIMUM_CLEAR_SPACE,
    );
  });
});
