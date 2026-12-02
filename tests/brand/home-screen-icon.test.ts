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
const MARINHO = "#0E2A5C";

/** Width, height and the top-left pixel of an 8-bit, non-interlaced PNG. */
function readPng(file: string) {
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
    }
    if (type === "IDAT") data.push(body);
    offset += 12 + length;
  }

  // The first row's filter cannot change the first pixel: every predictor
  // reads zeros there, so the bytes after the filter byte are the pixel.
  const pixel = inflateSync(Buffer.concat(data)).subarray(1, 5);
  const alpha = colorType === 6 ? pixel[3] : 255;
  const corner = `#${[...pixel.subarray(0, 3)]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();

  return { width, height, colorType, corner, alpha };
}

describe("Home Screen icon", () => {
  it("is declared in the portal page", () => {
    const page = fs.readFileSync(
      path.join(repositoryRoot, "index.html"),
      "utf8",
    );

    expect(page).toMatch(
      /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png" \/>/,
    );
  });

  it("is a 180 × 180 Marinho square", () => {
    const icon = readPng(
      path.join(repositoryRoot, "public/apple-touch-icon.png"),
    );

    expect([icon.width, icon.height]).toEqual([180, 180]);
    expect([2, 6]).toContain(icon.colorType);
    expect(icon.corner).toBe(MARINHO);
    expect(icon.alpha).toBe(255);
  });
});
