# Tasks

## 1. Astro project scaffold (#25)

- [x] 1.1 Initialize Astro project in the repo root (replace the current Vite setup for the site shell; keep the engine untouched); verify `npm run dev` starts a dev server on port 4321
- [x] 1.2 Configure `astro.config.mjs` with the site URL (`calculanf.com.br`), output `static`, and integrations: `@astrojs/preact`, `@astrojs/sitemap`
- [x] 1.3 Create `src/env.d.ts` with TypeScript types for Astro content collections; verify typecheck passes
- [x] 1.4 Add `.env.example` with `PUBLIC_SITE_URL=calculanf.com.br`; verify the real `.env` is gitignored

## 2. Layout, navigation, and theme (#26)

- [x] 2.1 Create `src/layouts/BaseLayout.astro`: HTML shell with `<head>` (charset, viewport, tokens.css, fonts.css, favicon links, default OG tags), `<header>` with navigation, `<main>`, `<footer>` with institutional links; verify all pages use this layout
- [x] 2.2 Create `src/components/Navigation.astro`: responsive top nav with links to all pages; hamburger menu on mobile; verify the menu opens/closes with keyboard and mouse
- [x] 2.3 Create `src/components/Footer.astro`: institutional links (Sobre, Termos de Uso, Privacidade, Cookies, Licenças, Contato) and brand wordmark; verify all pages include the footer
- [x] 2.4 Create `src/components/ThemeToggle.tsx`: Preact component that toggles `data-theme` on `<html>` and persists in `localStorage`; verify the toggle works and survives page reload
- [x] 2.5 Create `src/styles/layout.css`: base styles for the layout grid, max-width 1200 px centered content, responsive breakpoints at 768 px and 1024 px; verify CLS stays under 0.05

## 3. Parallax background integration (#27)

- [x] 3.1 Import `generateParallaxHTML` from `src/engine/parallax.ts` into the base layout and render the parallax container as the first child of `<main>`; verify symbols render in all three depth layers
- [x] 3.2 Import `src/styles/parallax.css` in the base layout; verify `prefers-reduced-motion` disables parallax movement and `@media print` hides it
- [x] 3.3 Verify the parallax does not interfere with text readability (symbols are behind content with `z-index: 0` and `pointer-events: none`)

## 4. Home page (#28)

- [x] 4.1 Create `src/pages/index.astro`: headline "CalculaNF — Calculadora da Reforma Tributária", subtitle "Calcule seu novo imposto", CTA button "Calcular" linking to the simulator; verify the page has unique `<title>` and `<meta description>`
- [x] 4.2 Add JSON-LD structured data (`WebApplication`) to the home page `<head>`; verify it passes Google's structured data test
- [x] 4.3 Add Open Graph and Twitter meta tags specific to the home page; verify the OG image URL is absolute

## 5. Simulator pages (coming soon) (#29)

- [x] 5.1 Create `src/pages/simulador-pme.astro`: "coming soon" page for the small-business simulator with a brief description and estimated release quarter; verify it links back to the home page (no release quarter shown: none was decided)
- [x] 5.2 Create `src/pages/simulador-empresa.astro`: "coming soon" page for the company simulator; verify
- [x] 5.3 Create `src/pages/calculadora-itens.astro`: "coming soon" page for the item calculator; verify
- [x] 5.4 Create `src/pages/comparativo.astro`: "coming soon" page for the legacy-vs-new comparison tool; verify

## 6. Guides and glossary (#30)

- [x] 6.1 Create `src/content/guides/` directory with one `.md` file per guide (e.g., `reforma-tributaria.md`, `como-usar-a-calculadora.md`); verify Astro content collections render them
- [x] 6.2 Create `src/pages/guia/[slug].astro`: dynamic page for each guide, rendered from the content collection; verify navigation from the home page works
- [x] 6.3 Create `src/content/glossary/` directory with glossary entries as `.md` files (e.g., `ibs.md`, `cbs.md`, `ist.md`, `regime-perg`; verify content collections render them
- [ ] 6.4 Create `src/pages/glossario.astro`: searchable glossary listing all entries; verify the search box filters entries in real time (client-side Preact component)
- [x] 6.5 Create `src/pages/glossario/[slug].astro`: dynamic page for each glossary entry; verify links in help text navigate to the correct entry

## 7. Result sharing components (#31)

> Reopened: the components exist but no page renders them and nothing tests them. They are verified when the first simulator uses them. Moved to `add-legacy-vs-new-comparison` group 11 (owner approved the design, 22/12/2026).

- [ ] 7.1 Create `src/components/ShareButtons.tsx`: Preact component with buttons for print, copy, WhatsApp, e-mail, and share link; verify each button triggers the correct action
- [ ] 7.2 Implement the print action: call `window.print()` with a print-specific CSS class on the result container; verify the `@media print` styles produce a clean A4 layout
- [ ] 7.3 Implement the copy action: use the Clipboard API to copy a plain-text summary including the brand name and educational disclaimer; verify the clipboard content is correct
- [ ] 7.4 Implement the WhatsApp share: open `https://wa.me/?text=<encoded-message>` with the result summary and site URL; verify the message includes the educational disclaimer
- [ ] 7.5 Implement the e-mail share: open `mailto:<>?subject=Cálculo CalculaNF&body=<encoded-message>`; verify
- [ ] 7.6 Implement the share link: encode all form values as hash-fragment query parameters; generate a URL like `calculanf.com.br/simulador-pme#ibs=1.5&cbs=1.5&...`; verify the client reads the hash on page load and pre-fills fields
- [ ] 7.7 Implement the CNPJ opt-out checkbox in the share link flow; verify the CNPJ is excluded when the user unchecks
- [ ] 7.8 Implement the save action: generate a `calculanf-<YYYY-MM-DD>.txt` file download with the result summary, calculation steps, and legal basis; verify the file content is correct

## 8. Interactive simulator shell (Preact) (#32)

> Reopened for the same reason as group 7. Moved to `add-legacy-vs-new-comparison` group 9.

- [ ] 8.1 Create `src/components/SimulatorShell.tsx`: Preact component that wraps a simulator with profile selector, input mode toggle (form/guided), and the result display area; verify it renders empty initially
- [ ] 8.2 Create `src/components/ProfileSelector.tsx`: Preact component with buttons for each profile (tech PJ, MEI, doctors, other regulated, retail, general services, general); verify selecting a profile pre-fills known defaults
- [ ] 8.3 Create `src/components/InputModeToggle.tsx`: Preact component with two buttons (Form | Guided Assistant); verify toggling switches the view without losing entered values
- [ ] 8.4 Create `src/components/FormField.tsx`: Preact component for a single form field with label, help icon (ⓘ), input element, and "Não sei" button; verify the help tooltip shows plain-PT-BR text
- [ ] 8.5 Create `src/components/GuidedAssistant.tsx`: Preact component that shows one question at a time with "Anterior" and "Próximo" buttons; verify it shares the same answer store as form mode
- [ ] 8.6 Create `src/components/ResultDisplay.tsx`: Preact component that renders the result with step-by-step calculation, legal basis citations, and the educational disclaimer; verify the output matches the engine's JSON output

## 9. Institutional pages (#33)

- [x] 9.1 Create `src/pages/sobre.astro`: project description, mission, and limitations; verify it links to the engine version and database version (links to "Como calculamos: versões em uso"; e2e `acessibilidade.spec.ts`)
- [x] 9.2 Create `src/pages/termos.astro`: terms of use stating the educational nature of the content; verify
- [x] 9.3 Create `src/pages/privacidade.astro`: privacy policy confirming no simulation data is collected, form message retention (12 months), and cookie usage; verify
- [x] 9.4 Create `src/pages/cookies.astro`: cookie policy describing theme preference cookie and any analytics cookies; verify
- [x] 9.5 Create `src/pages/licencas.astro`: licenses for all third-party dependencies (software and fonts); verify each license includes a link to the full text
- [x] 9.6 Create `src/pages/contato.astro`: contact information and the contact form (links to task group 10); verify
- [x] 9.7 Create `src/pages/como-calculamos.astro` (spec calculation-transparency): methodology, data sources, engine and database versions, how to report a problem; link it from the footer; verify

## 10. Contact forms (Cloudflare Worker) (#34)

- [x] 10.1 Create `workers/forms.ts`: Cloudflare Worker that handles POST requests for contact, feature-request, and partnership forms; verify it compiles with Wrangler
- [x] 10.2 Implement Turnstile token verification in the Worker: send the token to `https://challenges.cloudflare.com/turnstile/v0/siteverify` and reject requests with `success: false`; verify
- [x] 10.3 Implement e-mail forwarding via Cloudflare Email Routing: the Worker forwards the form data to the owner's e-mail; verify (test with a dummy e-mail)
- [x] 10.4 Implement rate limiting: track submissions per e-mail address per hour; reject with a 429 status after 10 submissions; verify
- [x] 10.5 Create `src/components/ContactForm.tsx`: Preact component that renders the contact form (name, e-mail, message) with a Turnstile widget; verify the form submits to the Worker endpoint
- [x] 10.6 Create `src/components/FeatureRequestForm.tsx`: Preact component with name, e-mail, and description fields; verify
- [x] 10.7 Create `src/components/PartnershipForm.tsx`: Preact component with name, organization, e-mail, and message fields; verify
- [x] 10.8 Add `wrangler.toml` with the Worker name, route, and environment variable placeholders (`TURNSTILE_SECRET_KEY`, `TURNSTILE_SITE_KEY`); verify Wrangler validates the config

## 11. SEO and metadata (#35)

- [x] 11.1 Create `public/sitemap.xml` (static, generated at build time by Astro's sitemap integration); verify it lists all public pages with `<lastmod>` dates
- [x] 11.2 Create `public/robots.txt` with `User-agent: *\nAllow: /`; verify
- [x] 11.3 Ensure every page has a unique `<title>` (max 60 chars) and `<meta name="description">` (max 160 chars); verify with a build-time check
- [x] 11.4 Ensure every page includes Open Graph and Twitter meta tags; verify the OG image is absolute
- [ ] 11.5 Verify Core Web Vitals targets on mobile (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1) using Lighthouse CI or manual testing

## 12. Accessibility (#36)

- [x] 12.1 Run `axe-core` automated accessibility checks on all pages; verify no WCAG 2.1 AA violations (contrast, keyboard navigation, heading hierarchy, accessible names); verify no contrast violations
- [ ] 12.2 Verify all interactive elements are keyboard-navigable (tab order, focus visible, escape closes menus); verify (partial: the first Tab stops have a visible focus; Escape on the menus is not tested yet)
- [x] 12.3 Verify semantic HTML structure: proper `<header>`, `<nav>`, `<main>`, `<footer>`, heading hierarchy (h1 → h2 → h3); verified by built HTML tests

## 13. Quality Gates (#37)

- [x] 13.1 Build compiles cleanly: `npm run build`
- [x] 13.2 Linter passes: `npm run lint`
- [x] 13.3 Strict type checking passes: `npm run typecheck`
- [x] 13.4 Coverage threshold is maintained or raised: `npm run test:coverage`
- [ ] 13.5 Verify the site renders correctly in Chrome, Firefox, and Safari (manual check on desktop and mobile)
- [ ] 13.6 Verify the dark theme matches the brand guide (visual comparison against `docs/brand/v2/V2-Celular.dc.html`)
- [x] 13.7 Verify fonts load without FOIT/FOUT (using `font-display: swap`)
