# Proposal

## Why

The site needs a recognizable, trustworthy identity before any screen is built:
the name **CalculaNF** was chosen (see `docs/identidade-nomes.md`), but there is
no logo, palette, typography or tone of voice yet. Every later change (site
shell, simulators, ads, social sharing) depends on these decisions, and a lay
audience decides in seconds whether a tax site looks reliable.

## What Changes

- Several identity options for the owner to choose from, each with: logo
  (symbol + wordmark), light and dark palettes, typography pairing, a sample of
  the parallax background, and sample screens on mobile and desktop.
- After the choice, the brand guide in `docs/brand/` (PT-BR): logo usage, clear
  space, minimum sizes, color tokens for both themes with contrast ratios,
  typography scale, iconography, tone of voice with do/don't examples, and the
  rules of the parallax background.
- Final assets: logo in SVG (full color, single color, light and dark versions),
  favicon and app icons, social sharing image template (Open Graph), and the
  design tokens file the site will consume.

This change has no runtime behavior of its own, so it carries no spec deltas
(`skip_specs: true`); the site shell change turns the tokens into behavior and
specifies it.

No **BREAKING** changes.

## Capabilities

### New Capabilities
<!-- None: brand assets and documentation only. -->

### Modified Capabilities
<!-- None. -->

## Impact

- **Docs and assets only:** `docs/brand/` and the logo/icon files.
- **Fonts:** typography options use only fonts with a free license that allows
  self-hosting (SIL Open Font License), so no font service is called at
  runtime and no visitor data goes to a font provider.
- **Trademark:** the name and logo should be checked at INPI before launch; a
  mixed mark (name + logo) is the likely filing.
- **Personal data, database, queues, public API, secrets:** none.
- **Dependencies:** none.

## Decisions taken in review

1. **Direction:** v2 "Caderneta & Recibo" (physical office objects on a desk); the three v1 options were discarded as too generic. Boards in `docs/brand/v2/`, guide in `docs/brand/guia.md`.
2. **Symbol and wordmark:** the outlined receipt with "R$" on a lime highlight; "Calcula" + "NF" in bold (not italic), terracotta on light, light coral on dark. The symbol works alone as the app icon and social avatar.
3. **Typography:** Newsreader + Public Sans + IBM Plex Mono, all SIL OFL, self-hosted.
4. **Palette:** plum, terracotta, coral, lime highlight, paper and pastels; dark theme on pure black for OLED screens. Coral is never a background for small text in plum (contrast 4.2:1); small text on coral is black.
5. **Shapes:** trapezoid, torn, chipped and tape cuts, no rounded corners; torn edges vary from sheet to sheet.
6. **Paper detail:** subtle and behind the text; creases cross the whole sheet; sparse recycled-paper specks; almost plain page background; all of it left out of print.
7. **Overlays and mobile menu:** help as a sticky note, "Não sei" as an index card (bottom sheet on phones), dialogs as a torn-off sheet, notices as tape, mobile menu as a notebook table of contents with file tabs.

INPI (2026-12-18): the owner searched "CalculaNF" and found no registration, so the name is free to use; registering the trademark is optional and left for later.

Still open: drawing the final symbol as SVG curves.
