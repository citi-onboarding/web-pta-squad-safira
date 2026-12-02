---
change_id: update-design-tokens
date: 2026-12-02
status: in-progress # in-progress | shipped | deprecated
owners: [Beatriz]
tags: [design-system, documentation]
related_adrs: [] # Not applicable: documentation and one icon; ADR-001 still applies.
openspec_change: openspec/changes/update-design-tokens/
---

# Visual proposal, charts and manager app in DESIGN.md, and the Home Screen icon

## Objective

Make `DESIGN.md` the written reference for the visual proposal the client liked (with the weekly revenue gauge) and for the manager app, so later screens (FRONT-07 and the manager app) follow it and the `distrilux-ui` skill checks it. Give the portal a DistriLux icon on an iPhone Home Screen.

## Change made

- `DESIGN.md`:
  - new "Visual proposal (client presentation)" section: the screens it covers, the rule that they show the same information, what it does not decide (colors, fonts, themes) and its status (presented and well received; formal approval pending; the gauge approved by the squad manager on 01/12/2026). It is told apart from the brand guide, whose title also says "proposta visual";
  - new "Charts" section: the weekly revenue gauge (scale 25 % above the larger week, rounded up to R$ 100.000; Bruma track, Capibaribe arc, Marinho needle and previous-week mark, Ardósia ticks; value and variation written next to it) and the bars (8 px, Capibaribe over Bruma; monthly bars with the partial month hatched);
  - new "Manager app" section: screens, light appearance only, type scale tokens, field outline, disabled buttons, icons;
  - Typography weights fixed to Regular 400, Semibold 600 and Bold 700; Logo names the Home Screen icon and its clear space.
- `index.html`: `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`.
- `public/apple-touch-icon.png`: 180 × 180, stacked negative logo 112 px wide on a full Marinho square.

## Resulting behavior

- Adding the portal to an iPhone Home Screen shows the DistriLux logo on Marinho instead of a generic icon.
- `DESIGN.md` has no observable behavior; it changes what new screens must follow.

## Impact

- No change to components, routes, tokens, themes or the API.
- The manager app repository applies the same values in its change `update-design-tokens`.
- `DESIGN.md` is read from `develop` by the `distrilux-ui` skill of both repositories, so the new sections reach it when this change merges.

## Validations executed

- `pnpm exec vitest run tests/brand`: 3 tests passed. Red recorded in the PM review: at 1e392e0 the first two failed (no link, no image), and the logo test failed on a plain Marinho icon.
- `openspec validate --all --strict --no-interactive`: 4 passed, 0 failed.
- Prettier check of `DESIGN.md`, `index.html` and the change: passed.
- `DESIGN.md` reviewed end to end for contradictions between sections; the chart rules checked against the manager app code (`revenue-gauge.ts`, weekly summary screen) and the proposal's HTML (bars drawn at 6 px there; 8 px here to keep the 4 px grid).
- `pnpm verify` on macOS: typecheck, lint, 53 test files and 352 tests, strict OpenSpec validation (4 passed) and skills check all passed.
- `pnpm build` on macOS: built; `public/apple-touch-icon.png` copied to `dist/`.
- `pnpm format:check`: passed.
- `npx @google/design.md lint DESIGN.md` (0.4.0): 0 errors, 0 warnings.
- Home Screen icon on an iPhone (Safari): adding the portal to the Home Screen shows the DistriLux logo on Marinho. Signing in from the phone was not tested (the local `.env.local` points the API to `localhost`).

## Related artifacts

- Proposal: `openspec/changes/update-design-tokens/proposal.md`
- Design: `openspec/changes/update-design-tokens/design.md`
- Specification: `openspec/changes/update-design-tokens/specs/design-system/spec.md`
- Tasks: `openspec/changes/update-design-tokens/tasks.md`
- ADR: not applicable.

## Usage

- Before a screen task, read `DESIGN.md`, then check the prototype checklist, the original DistriLux prototype and the visual proposal.
- Home Screen icon: open the portal in Safari on the iPhone, Share → Add to Home Screen.

## Implementation notes

- The icon was rendered from `public/favicon.svg` without its rounded corners; iOS applies its own mask.
- The visual proposal's HTML is not added to the repository: it carries placeholder colors and fonts that agents would copy (design D1).
