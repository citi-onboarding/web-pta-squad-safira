## 1. SDD

- [x] 1.1 Write `proposal.md`, `specs/design-system/spec.md` and `design.md`, and run `pnpm exec openspec validate add-design-system --strict`
- [x] 1.2 Record the approved visual identity and the squad manager's answers (theme switch, demo mode, chips, captions)
- [x] 1.3 Write ADR-001 and `DESIGN.md`
- [x] 1.4 Add the logo and tile SVGs to `src/shared/assets/brand/`
- [x] 1.5 Decide the demo shortcuts (only the email; decided without the squad manager because of the deadline)

## 2. Red (developer writes the failing tests)

Component tests live in `src/shared/components/ui/__tests__/`, one file per component at least.

- [x] 2.1 Money formatter: positive, zero, negative (client C0044) and large values
- [x] 2.2 Button: disabled and in-progress do not run the action; focusable with the keyboard
- [x] 2.3 Text field and select: label linked to the control; error marks it invalid and is announced; disabled does not accept input
- [x] 2.4 Status chip: the three client statuses and the order/credit statuses render their text and icon; only error statuses use the error variant; Ativo has no fill
- [x] 2.5 Banner: information and error show icon and text; error is announced
- [x] 2.6 Loading, empty, error with "Tentar de novo": loading is announced; empty shows its message; error shows its message and "Tentar de novo" calls the retry function
- [x] 2.7 Table and card: table has a header row and numeric cells aligned right; at phone width rows render as stacked cards with the same information; card renders its title and content
- [x] 2.8 Sync indicator: available ("Sincronizado com o ERP em 19/11/2026 14:02") and unavailable ("ERP fora do ar · dados de 19/11/2026 14:02") with icon
- [x] 2.9 Modal: Esc and cancel close it; focus stays inside; focus returns to the trigger
- [x] 2.10 Theme: follows the system without a stored choice; the button "Ativar tema escuro" switches and is renamed "Ativar tema claro"; the choice survives a reload; keyboard works; storage failure falls back to the system
- [x] 2.11 Shell: header shows logo, name and role and theme switch; current menu entry is highlighted; the phone menu select navigates; FRONT-01 shell tests keep passing
- [x] 2.12 Sign-in: brand panel texts and logo name; tile hidden from screen readers; theme button on the form side; error alert with both fields invalid; "Entrando…" while pending; update FRONT-01 tests only where these change them
- [x] 2.13 Demo mode: no shortcuts or "Simular" outside demo mode; "Simular" shown in demo mode; "Erro" and "Entrando" show their state without calling the back end (shortcut tests come with task 3.11)
- [x] 2.14 Run `pnpm test` and confirm every new test fails for the expected reason
- [x] 2.15 Sign-in field checks: empty email, both empty, email not valid, messages gone after fixing; no request while a field is wrong
- [x] 2.16 Theme switch reads "ON" in the light theme and "OFF" in the dark theme, with its name as a tooltip
- [x] 2.17 Back link: "← Clientes" announced as "Voltar para Clientes" and opening the client list; "← Voltar" without a destination name
- [x] 2.18 Run `pnpm test` and confirm the new tests fail for the expected reason
- [x] 2.19 Demo shortcuts: "Gerente comercial" fills in only fernanda@distrilux.test, the password stays empty and focused, nothing is sent; not shown outside demo mode

## 3. Green (minimal production code)

- [x] 3.1 Run `shadcn init` with `components.json` aliases `@/shared/components/ui` and `@/shared/lib/cn`
- [x] 3.2 Add the tokens from `DESIGN.md` (light on `:root`, dark on `.dark`) and the Inter font to `src/shared/styles/globals.css`; derive the missing dark values and check them
- [x] 3.3 Add the money formatter in `src/shared/lib/`
- [x] 3.4 Add button, text field, select, table, card, status chip, banner and modal with the shadcn CLI and adapt them to the tokens
- [x] 3.5 Add loading, empty, error with "Tentar de novo" and the sync indicator
- [x] 3.6 Add the theme logic, the theme switch and the inline script in `index.html`
- [x] 3.7 Redo the sign-in screen with the components, the brand panel and the theme switch
- [x] 3.8 Style the application shell
- [x] 3.9 Add `VITE_DEMO_MODE` to the env schema and `.env.example` (default `false`)
- [x] 3.10 Add the "Simular" controls behind `VITE_DEMO_MODE`
- [x] 3.12 Turn off the browser validation balloon and add the sign-in field checks
- [x] 3.13 Theme switch with ON/OFF
- [x] 3.14 Add the back link component
- [x] 3.11 Add the demo shortcuts behind `VITE_DEMO_MODE`

## 4. Refactor

- [x] 4.1 Remove duplicated classes and raw colors; keep every test green
- [x] 4.2 Polish the visual with the `unslop` and `impeccable` skills, with `DESIGN.md` and the brand guide as the source of truth; when a suggestion conflicts with the approved identity, the identity wins

## 5. Consolidation

- [x] 5.1 Playwright + axe for the sign-in screen and a signed-in screen: desktop and 390 px, light and dark; no horizontal scrolling at 390 px; the first visit with the system in dark mode opens in the dark theme; the theme choice survives a page reload
- [x] 5.1.1 Check by hand that the keyboard focus is visible on every component, in both themes
- [x] 5.2 Compare the sign-in screen with the approved design, light and dark
- [x] 5.3 Fill the `context` block of `openspec/config.yaml` with the DistriLux domain
- [x] 5.4 Remove the template text from `README.md` and `index.html`, and add the favicon (stacked negative logo on Marinho)
- [x] 5.5 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`
- [x] 5.6 Write `docs/changes/add-design-system.md`

## 5A. Review fixes of pull request #11

- [x] 5A.1 Phone menu marks the entry the desktop menu highlights (trailing slash, letter case, pages under an entry) and navigates from a page outside the menu
- [x] 5A.2 `VITE_DEMO_MODE` accepts "true"/"1"/"yes" in any letter case; any other value means outside demo mode instead of failing
- [x] 5A.3 Sign-in: changing a field after a rejected sign-in clears the alert and the invalid marks
- [x] 5A.4 Demo shortcuts clear the error and return "Simular" to "Normal"
- [x] 5A.5 Modal does not close while its action is in progress
- [x] 5A.6 Text field keeps the caller's description and adds the error message to it
- [x] 5A.7 Keep "Enviando" with the pencil and dashed outline: `DESIGN.md` and the prototype give it the same look as "Rascunho" (review finding not applied)
- [x] 5A.8 `cn` knows the type scale sizes, so a text color no longer removes them
- [x] 5A.9 On a page under a menu entry, the phone select reads "Dentro de <entry>" and choosing the entry opens it

## 6. Manager app (`mobile-pta-squad-safira`, separate branch and pull request)

- [x] 6.1 Replace the template values in `src/styles/tokens.json` with the brand tokens and Barlow with Inter (`src/providers/app-providers.tsx`) Not applicable to the web repository; covered by MOB-01 in the mobile repository (noted on 2026-12-02, FRONT-04).
- [x] 6.2 Update `app.json`: splash and adaptive icon background colors Not applicable to the web repository; covered by MOB-01 in the mobile repository (noted on 2026-12-02, FRONT-04).
- [x] 6.3 Replace `icon.png`, `adaptive-icon.png`, `splash-icon.png` and `favicon.png` with the logo (stacked negative on Marinho; splash with the light on "LUX") Not applicable to the web repository; covered by MOB-01 in the mobile repository (noted on 2026-12-02, FRONT-04).
- [x] 6.4 Run the app's checks and write its change summary Not applicable to the web repository; covered by MOB-01 in the mobile repository (noted on 2026-12-02, FRONT-04).
