import { matchPath } from "react-router-dom";

// A list that opens a page of another menu entry (a profile from "Clientes
// em risco") sends its own address, filters included, in the navigation
// state under this key. The menu keeps that list's entry marked and the
// page's back link returns to it. The key is its own, so another page's
// state never reads as an origin.
const ORIGIN_KEY = "origin";

export function originState(address: string): Record<string, string> {
  return { [ORIGIN_KEY]: address };
}

// The address a page was opened from, when the state has one. It must be a
// path of this portal: "//host" is an address of another site.
export function fromOfState(state: unknown): string | undefined {
  if (typeof state !== "object" || state === null || !(ORIGIN_KEY in state)) {
    return undefined;
  }
  const origin: unknown = (state as Record<string, unknown>)[ORIGIN_KEY];
  return typeof origin === "string" &&
    origin.startsWith("/") &&
    !origin.startsWith("//")
    ? origin
    : undefined;
}

// Whether the origin is the page at `base`, compared like the router does:
// letter case and a trailing slash are ignored, the query is not part of it.
export function isOriginAt(origin: string, base: string): boolean {
  const path = origin.split(/[?#]/)[0] ?? "";
  return matchPath({ path: base, caseSensitive: false }, path) !== null;
}
