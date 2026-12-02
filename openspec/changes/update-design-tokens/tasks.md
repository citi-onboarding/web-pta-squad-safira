## 1. SDD

- [x] 1.1 Write proposal, design, spec and tasks for `update-design-tokens`.
- [x] 1.2 Validate with `pnpm spec:validate` and get the developer's confirmation.

## 2. Red

- [x] 2.1 Developer writes the failing test for the Home Screen icon: `index.html` declares `/apple-touch-icon.png`, and the image is 180 × 180 with a Marinho background (`tests/brand/home-screen-icon.test.ts`).
- [ ] 2.2 Run the test and confirm it fails for the expected reason.

## 3. Green

- [x] 3.1 Add `public/apple-touch-icon.png` and the link in `index.html` (D5).
- [x] 3.2 Update `DESIGN.md`: visual proposal, Charts, Manager app, weights, Logo (D1–D4).
- [ ] 3.3 Run the tests and confirm they pass.

## 4. Refactor

- [ ] 4.1 Read `DESIGN.md` end to end for contradictions between sections; tests stay green.

## 5. Consolidation

- [ ] 5.1 Run `pnpm verify` and `npx @google/design.md lint DESIGN.md`.
- [ ] 5.2 Add the portal to an iPhone Home Screen and check the icon.
- [ ] 5.3 Write `docs/changes/update-design-tokens.md`.
