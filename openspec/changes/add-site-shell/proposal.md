# Proposal

## Why

The engine (`add-rtc-tax-engine`) and the brand (`add-brand-identity`) have no
place to live yet. CalculaNF needs a published site that a lay visitor can use
on any device, that search engines can index, and that earns trust by being
transparent and honest about being educational. Every simulator change plugs
into this shell, so its shared behavior (input modes, help, sharing,
transparency, legal pages, forms) is specified once here.

## What Changes

- The site published at `calculanf.com.br` as static, pre-rendered pages, with
  navigation between screens: home, legacy vs new comparison, small business
  simulator, company simulator, item calculator, guides, glossary and the
  institutional pages. Simulators that are not built yet show a "coming soon"
  page.
- Responsive layout for phone, tablet and desktop; light and dark themes
  following the system by default ("Auto"), with a manual switch; the dark
  theme on pure black for OLED screens.
- The visual language of `add-brand-identity` (`docs/brand/guia.md`): paper
  sheets, receipts and notes with subtle detail that never hurts contrast;
  shared rules for help notes, quick-choice menus, dialogs and notices; and a
  mobile menu shaped as a notebook table of contents.
- The parallax background of money and percentage symbols in pastel tones and
  blurred depth layers, reduced or still when the visitor prefers less motion.
- Two input modes for every simulator: **form** and **guided assistant**,
  sharing the same answers; profile selection (tech PJ, MEI, doctors and health
  professionals, other regulated professionals, retail, general services).
- Help on every field, a "Não sei" path on every question, and a glossary.
- Brand name and "calculanf.com.br" inside every result, so screenshots show
  their origin.
- Result sharing: print/PDF layout, copy as text, WhatsApp, e-mail, saving on
  the device and a share link carrying every filled value (CNPJ included, with
  an opt-out) after the `#`.
- Calculation transparency on every result (data source, step-by-step
  calculation, legal basis) plus a "Como calculamos" page, and the educational
  disclaimer on every result.
- Institutional pages: Sobre, Termos de uso, Privacidade, Cookies, Licenças,
  Contato.
- Three forms (general contact, feature request, partnerships) handled by a
  Cloudflare Worker with mandatory Turnstile anti-bot verification, delivering
  to the owner's e-mail through Cloudflare Email Routing.
- SEO foundations: static HTML for all content, unique titles and
  descriptions, sitemap, robots, structured data, Open Graph images, fast Core
  Web Vitals on mobile.

No **BREAKING** changes: first version of the site.

## Capabilities

### New Capabilities
- `site-shell`: Published site structure, navigation, responsive layout, themes, parallax background and accessibility baseline.
- `guided-input`: Form and guided-assistant input modes, profiles, field help, the "Não sei" path and the glossary.
- `result-sharing`: Printing, copying, WhatsApp and e-mail sharing, saving on the device and share links.
- `calculation-transparency`: Data source, calculation steps, legal basis and educational disclaimer shown with every result.
- `institutional-pages`: About, terms of use, privacy, cookies, licenses and contact pages.
- `contact-forms`: Contact, feature-request and partnership forms with anti-bot verification and e-mail delivery.
- `seo`: Search-engine and social-sharing requirements for every public page.

### Modified Capabilities
<!-- None. -->

## Impact

- **New code:** the static site, its build, the Cloudflare Worker for forms and
  their deployment workflows (GitHub Pages and Cloudflare).
- **Personal data (LGPD):** forms collect name, e-mail and message, sent only to
  the owner's mailbox and kept there for 12 months (approved), then deleted.
  Simulation values and the CNPJ stay in the browser and in share links the visitor creates; nothing is stored on any server.
- **Public surface:** the Worker's form endpoint is public and must resist abuse
  (Turnstile, rate limiting, size limits).
- **Secrets (by name only):** `TURNSTILE_SECRET_KEY` (Worker secret in
  Cloudflare) and the verified destination e-mail address configured in
  Cloudflare Email Routing. No secret lives in the repository.
- **Free-tier services:** GitHub Pages, Cloudflare (DNS, Workers, Turnstile,
  Email Routing).
- **New dependencies — approved in review:**

  | Dependency | Purpose | Decision |
  |---|---|---|
  | Static site generator | Pre-rendered pages with interactive simulators on top | Astro (approved: static output, ships no JS to content pages, built on Vite) |
  | UI library for the interactive parts | Forms, assistant, results | Preact (approved) |
  | Wrangler | Develop, test and deploy the Cloudflare Worker | Approved (required by Cloudflare) |
  | Playwright | End-to-end tests on mobile and desktop browsers | Approved |
  | axe-core | Automated accessibility checks | Approved |
  | Self-hosted font files | Brand typography without calling a font service | Approved; the families are chosen in `add-brand-identity` |

## Decisions taken in review

1. Form messages are kept in the owner's mailbox for 12 months, then deleted.
2. The dependencies above are approved: Astro, Preact, Wrangler, Playwright,
   axe-core and self-hosted font files.
