# Design

## Context

The `add-brand-identity` change delivers the visual identity of CalculaNF before any screen is built. The direction v2 "Caderneta & Recibo" was approved on 2026-12-18 after discarding three v1 options. The brand guide is in `docs/brand/guia.md` and `docs/brand/README.md`, and the canvas boards are in `docs/brand/v2/`.

This change converts those design decisions into concrete assets and a tokens file that the site shell (change 3) will consume.

## Goals / Non-Goals

**Goals:**
- Final SVG logo (outlined receipt with "R$" on lime highlight, wordmark "CalculaNF") in light and dark variants.
- Favicon (16×16, 32×32, 48×48) and app icon (192×192, 512×512).
- Social sharing image (Open Graph, 1200×630).
- Design tokens file (`src/styles/tokens.css` or equivalent) with all color tokens, typography scale, cut/shapes, and spacing.
- Self-hosted fonts (Newsreader, Public Sans, IBM Plex Mono) served from the site, no external font service.
- Parallax background implementation plan (symbols, pastel colors, three depth layers).

**Non-Goals:**
- Building the site shell (that's change 3).
- Writing the tone of voice guide in detail (the brand guide already has do/don't examples).
- Trademark filing at INPI (optional, left for later per proposal).

## Decisions

### 1. SVG logo: outlined receipt with R$

**Decision:** The symbol is a single-path SVG of the receipt outline, with "R$" inside on a lime highlight stroke. The wordmark is "Calcula" (Newsreader 500) + "NF" (Newsreader 700, terracotta/light-coral).

**Rationale:** The v2 canvas boards already show this as the chosen direction (symbol B). It works alone as an app icon and social avatar.

**Alternatives considered:**
- v1-A (Conta Clara): clean abstract mark — discarded as too generic.
- v1-B (Troco): receipt with rounded corners — discarded for the same reason.
- v1-C (Nota Digital): digital receipt icon — discarded.
- v1-B ($ instead of R$): R$ is more specific to Brazilian tax context.

### 2. Typography: Newsreader + Public Sans + IBM Plex Mono

**Decision:** All three fonts use SIL Open Font License, allowing self-hosting without any external service. They are bundled in the site build and served from `/fonts/`.

**Rationale:**
- Newsreader has the sophisticated serif character needed for titles and the logo.
- Public Sans is a clean, readable sans-serif for UI labels and buttons.
- IBM Plex Mono provides the monospaced receipt numbers.
- All three are available from Google Fonts' OFL mirror or directly from their repositories.

**Implementation:** Use `@font-face` with `font-display: swap` and `unicode-range` subsets to minimize download size. Only Latin subset is needed (PT-BR uses only Latin characters).

### 3. Color tokens as CSS custom properties

**Decision:** All brand colors are exposed as CSS custom properties (`--color-ameixa`, `--color-terracota`, etc.) in both `:root` and `[data-theme="dark"]` scopes.

**Rationale:** The site shell needs to consume these tokens for every component. CSS custom properties are the simplest, most widely supported mechanism for a static site.

### 4. Shapes: chamfered corners, trapezoids, torn edges

**Decision:** No `border-radius` anywhere. Shapes use:
- `clip-path` for trapezoids and chamfered corners.
- SVG `<path>` for torn edges (each sheet gets a different random tear).
- CSS `::before` / `::after` for tape effects.

**Rationale:** The brand guide's "cortes, não curvas" principle. Clip-path and SVG are well-supported in all target browsers.

### 5. Parallax background: CSS + minimal JS

**Decision:** The parallax background uses CSS `transform: translateZ()` for depth layers, with a small JS module that generates the symbol positions on page load (randomized, cached in `sessionStorage`). Symbols are Unicode text characters rendered in pastel colors.

**Rationale:** Keeps the background lightweight (no images to download). Respects `prefers-reduced-motion` by disabling parallax and reducing layers.

### 6. Fonts distribution strategy

**Decision:** Download the OTF/TTF files from the official SIL OFL repositories (Newsreader from GitHub, Public Sans from GitHub, IBM Plex Mono from GitHub). Bundle them in `public/fonts/` during the build. Use `font-display: swap` to avoid FOIT.

**Rationale:** Self-hosting avoids any third-party data collection (GDPR/LGPD compliance) and ensures the site works offline after the first visit.

## Security & Observability

No secrets, no personal data collection, no external API calls. The only external dependency during development is downloading the font files (SIL OFL licensed).

## Risks / Trade-offs

| Risk | Mitigation |
|---|---|
| Font files are large (~300 KB each subset) | Use `unicode-range` to download only the Latin subset; compress withwoff2; font-display: swap |
| SVG logo might not scale well at very small sizes (16×16 favicon) | Create a simplified version of the symbol for favicon sizes (just the receipt outline without R$) |
| Clip-path for torn edges may not work in older browsers | Graceful degradation: fallback to straight edges; target browsers are modern (Chrome 90+, Firefox 90+, Safari 15+) |
| Parallax background may cause jank on low-end devices | `prefers-reduced-motion` disables it; JS generates symbols once and caches in sessionStorage; CSS-only animation (no JS scroll handler) |

## Open Questions

1. **Font file sources:** Should we use the Google Fonts OFL mirror (easier URL) or the official SIL GitHub repositories (more reliable long-term)?
2. **Favicon format:** Include `.ico` (for legacy IE support — not needed) or only `.png` + `<link rel="icon">` (modern)?
3. **Social sharing image:** Should it include the logo + a tagline, or just the logo on a solid brand color?
