## Context

See proposal.md (Why). `DESIGN.md` follows the open DESIGN.md format: tokens in the front matter, rules in the sections, checked with `npx @google/design.md lint DESIGN.md`. The visual proposal is recorded in the project notes (`proposta-visual-apresentada-ao-cliente`) and its gauge is already implemented in the manager app (MOB-01, `revenue-gauge.ts`).

## Goals / Non-Goals

**Goals:**

- One written reference for the screens the visual proposal covers, without copying its placeholder colors and fonts.
- No contradiction between sections of `DESIGN.md`.

**Non-Goals:**

- New tokens in the front matter: the app's `input`, disabled colors and type scale already exist there.

## Decisions

### D1. The visual proposal owns layout and information, the brand owns the look

The proposal was drawn in grays with Manrope and JetBrains Mono because the identity was still open. `DESIGN.md` records it as the reference for the content, layout and states of the screens it covers, and says that its colors and fonts are replaced by the palette and by Inter. For each screen task, three references are checked: the prototype checklist, the original DistriLux prototype and the proposal.

- Alternative rejected: attach the proposal's HTML to the repository. It carries the placeholder colors and fonts, and agents would copy them.

### D2. Status written as it is

The proposal was presented to the client and well received; formal approval is pending. The squad manager approved its gauge for the product on 01/12/2026. `DESIGN.md` says exactly that, so nobody reads it as client-approved.

### D3. The gauge rule matches the code

Charts records the rule already implemented in the manager app: scale top 25% above the larger week, rounded up to the next R$ 100.000; arc Azul Capibaribe over a Bruma track; needle and previous-week mark Marinho; ticks Ardósia; the value always written next to it, where screen readers read it; the arrow follows the rounded number, with no arrow and "sem variação" at 0,0%. Bars: Capibaribe over Bruma, 8 px high with 4 px corners. Celeste keeps its palette role for chart accents that are not text; the gauge and the bars do not use it.

### D4. Themes per product

The portal has light and dark themes; the manager app has only the light appearance for now. The proposal section says the portal screens follow both themes, and the Manager app section says the app is light only, so the two sections agree.

### D5. Home Screen icon

`public/apple-touch-icon.png`, 180 × 180 px, generated from `public/favicon.svg` without its rounded corners (iOS applies its own mask) and with the logo 112 px wide, so it keeps the ½X clear space (34 px on each side, 24 px required), declared with `<link rel="apple-touch-icon" href="/apple-touch-icon.png">` in `index.html`. A Vitest test reads the link in `index.html` and decodes the PNG: size, Marinho corners, and the box of the logo (112 px wide, at least 24 px from every edge).

## Risks / Trade-offs

- [The proposal can still change with the client] → `DESIGN.md` states the status; a later change updates the section.
- [`DESIGN.md` lint needs network to fetch `@google/design.md`] → Run by the developer on her machine before the pull request.
