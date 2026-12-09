import { describe, expect, it } from "vitest";

import { syncLogAddress } from "../lib/sync-log-address";

describe("syncLogAddress", () => {
  it("leaves the first page out of the address", () => {
    expect(syncLogAddress(1)).toBe("/sync");
  });

  it("keeps a later page as pagina", () => {
    expect(syncLogAddress(3)).toBe("/sync?pagina=3");
  });
});
