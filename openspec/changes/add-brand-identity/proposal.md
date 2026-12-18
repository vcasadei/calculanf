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

## Decisions to take in review

1. Which identity option (or which mix of options) becomes the brand.
2. Whether the symbol should work alone as the app icon and avatar on social
   networks (recommended, since "CalculaNF" is long for small sizes).
