## 1. SDD

- [x] 1.1 Write proposal, design, spec and tasks for `update-design-tokens`.
- [x] 1.2 Validate with `pnpm spec:validate` and get the developer's confirmation.

## 2. Red

- [x] 2.1 Developer writes the failing test for the Home Screen icon: `index.html` declares `/apple-touch-icon.png`, and the image is 180 × 180 with a Marinho background (`tests/brand/home-screen-icon.test.ts`).
- [x] 2.2 Run the test and confirm it fails for the expected reason. 2026-12-02, at 1e392e0: `vitest run tests/brand/home-screen-icon.test.ts` → 2 failed (`index.html` has no touch icon link; `public/apple-touch-icon.png` does not exist).

## 3. Green

- [x] 3.1 Add `public/apple-touch-icon.png` and the link in `index.html` (D5).
- [x] 3.2 Update `DESIGN.md`: visual proposal, Charts, Manager app, weights, Logo (D1–D4).
- [x] 3.3 Run the tests and confirm they pass.

## 4. Refactor

- [x] 4.1 Read `DESIGN.md` end to end for contradictions between sections; tests stay green.

## 5. Consolidation

- [x] 5.1 Run `pnpm verify` and `npx @google/design.md lint DESIGN.md`.
- [x] 5.2 Add the portal to an iPhone Home Screen and check the icon.
- [x] 5.3 Write `docs/changes/update-design-tokens.md`.

## 6. PM review (#18)

- [x] 6.1 `DESIGN.md`: Medium (500) for short interface labels, as the shared components use it; the manager app's unused Light and Medium faces; the variation with no arrow at 0,0%; charts read their figures from the text next to them.
- [x] 6.2 Design D3: bars 8 px high with 4 px corners.
- [x] 6.3 Red: test that the icon shows the logo 112 px wide with the ½X clear space, run against a plain Marinho icon → 1 failed; the PNG reader rejects other bit depths and interlacing; the link is read by its attributes.
- [x] 6.4 Green: the test passes on `public/apple-touch-icon.png`; run `pnpm verify` again.
