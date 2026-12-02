## Why

`DESIGN.md` is the rule every new screen follows, read by people and by the `distrilux-ui` skill. Two gaps showed up during task MOB-01: the visual proposal the squad manager presented to DistriLux (the one the client liked, with the weekly revenue gauge) is not in it, so tasks such as FRONT-07 have no written reference for it; and it does not describe the manager app, whose tokens drifted from it. It also says the weights are "Regular, Medium, Bold" while the tokens use 400, 600 and 700. The squad manager approved closing these gaps on 01/12/2026. Separately, the portal added to an iPhone Home Screen shows a generic icon.

## What Changes

- `DESIGN.md`: add the visual proposal (screens it covers, the rule that those screens show the same information, what it does not decide), a Charts section (the weekly gauge and the bars) and a Manager app section (screens, light appearance only, type scale, field outlines, disabled buttons, icons); fix the weights to Regular 400, Semibold 600 and Bold 700; name the apple-touch-icon in the Logo section.
- Portal: declare a Home Screen icon (the DistriLux logo on Marinho) in the page.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: adds the Home Screen icon requirement. The capability was introduced by change `add-design-system`, which is not archived yet, so the requirement is written as an addition. The `DESIGN.md` text is documentation and adds no other behavior.

## Impact

- Code: `index.html` and a new image, `public/apple-touch-icon.png`. No component or route changes.
- API, environment, security and privacy: none. The logo is public brand material.
- Accessibility: none for the icon. `DESIGN.md` records the contrast rules already in force (field outline 3:1, disabled text 4.5:1, chart values always written).
- Documentation: `DESIGN.md` and `docs/changes/update-design-tokens.md`.
- Other repository: the manager app applies the same values in its change `update-design-tokens`.

### In scope

- `DESIGN.md`, `index.html`, `public/apple-touch-icon.png`.

### Out of scope

- Building the Painel do comercial screens (FRONT tasks).
- Formal approval of the visual proposal by the client.
- Changing tokens, components or themes of the portal.
