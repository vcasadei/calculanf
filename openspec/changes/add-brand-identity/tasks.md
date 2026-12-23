# Tasks

## 1. SVG Logo and Wordmark (#17)

- [x] 1.1 Create `public/logo.svg`: outlined receipt symbol with "R$" on lime highlight, sized 240×320 viewBox; verify it renders correctly in a browser
- [x] 1.2 Create `public/logo-wordmark.svg`: symbol + "Calcula" (Newsreader 500) + "NF" (Newsreader 700, terracotta `#B8432A`); verify the wordmark is self-contained (no external font dependency for the symbol part)
- [x] 1.3 Create `public/logo-wordmark-dark.svg`: same wordmark with "NF" in light coral `#FF7A57` and text in `#F3EEF8`; verify contrast ratios meet WCAG AA for large text
- [x] 1.4 Create a simplified symbol-only version (no text) for favicon/app icon use; verify it is recognizable at 16×16 px
- [x] 1.5 Document logo usage in `docs/brand/guia.md` (clear space, minimum sizes, do/don't examples); verify the documented rules match the SVG files

## 2. Favicon and App Icons (#18)

- [x] 2.1 Generate `public/favicon.svg` (from the simplified symbol) and `public/favicon-32x32.png` + `public/favicon-16x16.png`; verify the HTML `<link>` tags point to them
- [x] 2.2 Generate `public/apple-touch-icon.png` (180×180) and `public/icon-192.png` + `public/icon-512.png`; verify the `<meta>` tags for PWA icons are correct
- [x] 2.3 Create `public/manifest.json` with name, short_name, description, theme_color (`#2A1E3B`), background_color (`#FFFDF8`), display (`standalone`), and the icon entries; verify it passes the lighthouse PWA audit criteria

## 3. Social Sharing Image (#19)

- [x] 3.1 Create `public/og-image.png` (1200×630): logo centered on a solid brand color background (`#2A1E3B`) with the subtitle "Calcule seu novo imposto" in paper color; verify it renders correctly when shared on WhatsApp and Twitter
- [x] 3.2 Add `<meta property="og:image">` and `<meta name="twitter:image">` to the HTML head; verify the URLs are absolute

## 4. Design Tokens (#20)

- [x] 4.1 Create `src/styles/tokens.css` with all color tokens as CSS custom properties: `--color-ameixa`, `--color-ameixa-noite`, `--color-terracota`, `--color-coral`, `--color-coral-claro`, `--color-lima`, `--color-papel`, `--color-mesa`, `--color-tinta-suave`, `--color-pastel-rosa`, `--color-pastel-lilas`, `--color-pastel-azul`, `--color-pastel-amarelo`, `--color-pastel-verde`, `--color-preto`, `--color-cartao-noite`, `--color-kraft-noite`; verify each hex matches `docs/brand/guia.md`
- [x] 4.2 Add `:root` and `[data-theme="dark"]` blocks with the appropriate token values; verify the dark theme uses `--color-preto` as background
- [x] 4.3 Add typography tokens: `--font-heading`, `--font-ui`, `--font-mono`, with their font-family, weight, and size scale (12, 14, 16, 20, 26, 32, 44, 56); verify they match the brand guide
- [x] 4.4 Add shape tokens: `--cut-chamfer`, `--cut-trapezoid`, `--cut-torn` as `clip-path` values; verify they produce the expected shapes
- [x] 4.5 Add spacing and sizing tokens: `--space-xs` through `--space-xl`, `--btn-height`, `--field-height`; verify consistency with the brand guide's 48 px button height

## 5. Fonts (#21)

- [x] 5.1 Download Newsreader (regular, 500, italic) from the SIL OFL repository and save as WOFF2 in `public/fonts/newsreader/`; verify the files are valid WOFF2
- [x] 5.2 Download Public Sans (400, 500, 600, 700) and save as WOFF2 in `public/fonts/public-sans/`; verify
- [x] 5.3 Download IBM Plex Mono (400, 500, 600) and save as WOFF2 in `public/fonts/ibm-plex-mono/`; verify
- [x] 5.4 Create `src/styles/fonts.css` with `@font-face` declarations for each font, using `font-display: swap` and `unicode-range: U+0000-00FF` (Latin subset only); verify the font loads correctly and no external request is made
- [x] 5.5 Add a license file `public/fonts/LICENSE` with the SIL OFL notices for all three fonts; verify it is included in the data release (task 10.1 of add-rtc-tax-engine already packs licenses)

## 6. Parallax Background (#22)

- [x] 6.1 Create `src/lib/parallax.ts`: generates a deterministic set of parallax symbols (R$, %, §, ¢, ½, ‰, №, =, ÷, ×) with pastel colors, sizes, positions, and depth layers; symbols are rendered as inline SVG `<text>` elements; verify the output is deterministic for a given seed
- [x] 6.2 Create `src/styles/parallax.css`: CSS for the three depth layers with `transform: translateZ()` for parallax; verify it respects `prefers-reduced-motion` (disables parallax, keeps symbols static)
- [x] 6.3 Add the parallax container to the shell layout (behind all content); verify symbols are visible but don't interfere with text readability (contrast meets AA for decorative elements)
- [x] 6.4 Ensure the parallax is excluded from print styles (`@media print { .parallax { display: none; } }`); verify

## 7. Quality Gates (#23)

- [x] 7.1 Build compiles cleanly: `npm run build`
- [x] 7.2 Linter passes: `npm run lint`
- [x] 7.3 Strict type checking passes: `npm run typecheck`
- [x] 7.4 Coverage threshold is maintained or raised: `npm run test:coverage`
- [x] 7.5 Verify the logo SVG renders correctly in Chrome, Firefox, and Safari (manual check on desktop) (verified by the owner on 23/12/2026)
- [x] 7.6 Verify the dark theme colors match the brand guide (visual comparison against `docs/brand/v2/V2-Celular.dc.html`) (verified by the owner on 23/12/2026)
- [x] 7.7 Verify fonts load without FOIT/FOUT (using `font-display: swap` and a small swap threshold)
