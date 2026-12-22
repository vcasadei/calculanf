/**
 * Parallax background — deterministic symbol generator.
 *
 * Generates a reproducible set of decorative symbols for the
 * site's parallax background. Symbols are Unicode text characters
 * rendered in pastel colors across three depth layers.
 *
 * The output is deterministic for a given seed, allowing the same
 * layout on every page load (cached in sessionStorage).
 *
 * Respects `prefers-reduced-motion` — when set, parallax is
 * disabled and symbols stay static.
 *
 * @module parallax
 */

/**
 * A single parallax symbol instance.
 */
export interface ParallaxSymbol {
  /** Unicode character to render (e.g. "R$", "%", "§"). */
  char: string;
  /** Pastel color in hex. */
  color: string;
  /** Font size in px. */
  size: number;
  /** Horizontal position in px (0–1000 scale). */
  x: number;
  /** Vertical position in px (0–1000 scale). */
  y: number;
  /** Rotation in degrees. */
  rotation: number;
  /** Depth layer: 0 = far (slowest), 1 = mid, 2 = near (fastest). */
  depth: 0 | 1 | 2;
  /** Opacity (0–1). */
  opacity: number;
}

/**
 * All pastel colors used for parallax symbols.
 */
const PASTEL_COLORS = [
  "#FFC9B5", // rosa
  "#CDBEF0", // lilas
  "#9FC4F5", // azul
  "#FFE98A", // amarelo
  "#B7EBD2", // verde
] as const;

/**
 * Characters used as parallax symbols.
 */
const SYMBOLS = ["R$", "%", "§", "¢", "½", "‰", "№", "=", "÷", "×"] as const;

/**
 * Depth layer configurations.
 */
const LAYERS = {
  0: { count: 18, sizeRange: [14, 22] as [number, number], opacityRange: [0.3, 0.45] as [number, number] },
  1: { count: 12, sizeRange: [18, 28] as [number, number], opacityRange: [0.35, 0.5] as [number, number] },
  2: { count: 8, sizeRange: [22, 36] as [number, number], opacityRange: [0.4, 0.55] as [number, number] },
} as const;

/**
 * Simple mulberry32 PRNG (seeded).
 * @param seed - Integer seed.
 * @returns A function that returns a float in [0, 1).
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return (state & 0xffff_ffff) / 0x1_0000_0000;
  };
}

/**
 * Generate a deterministic set of parallax symbols.
 * @param seed - Integer seed for reproducibility. Default: 42.
 * @returns Array of ParallaxSymbol objects.
 */
export function generateParallaxSymbols(seed: number = 42): ParallaxSymbol[] {
  const rng = createRng(seed);
  const symbols: ParallaxSymbol[] = [];

  const depths: Array<0 | 1 | 2> = [0, 1, 2];
  for (const depth of depths) {
    const config = LAYERS[depth];
    for (let i = 0; i < config.count; i++) {
      const idxChar = (rng() * SYMBOLS.length) | 0;
      const idxColor = (rng() * PASTEL_COLORS.length) | 0;
      const char = SYMBOLS[idxChar] ?? SYMBOLS[0];
      const color = PASTEL_COLORS[idxColor] ?? PASTEL_COLORS[0];
      const size = config.sizeRange[0] + rng() * (config.sizeRange[1] - config.sizeRange[0]);
      const x = rng() * 1000;
      const y = rng() * 1000;
      const rotation = rng() * 360;
      const opacity = config.opacityRange[0] + rng() * (config.opacityRange[1] - config.opacityRange[0]);

      symbols.push({ char, color, size, x, y, rotation, depth, opacity });
    }
  }

  return symbols;
}

/**
 * Render parallax symbols as inline HTML string.
 * Each symbol is an SVG `<text>` element positioned absolutely.
 * @param symbols - Array of ParallaxSymbol objects.
 * @returns HTML string for the parallax container.
 */
export function renderParallaxHTML(symbols: ParallaxSymbol[]): string {
  const depthClasses = ["parallax-layer--far", "parallax-layer--mid", "parallax-layer--near"];

  // Group symbols by depth layer
  const layers: Array<ParallaxSymbol[]> = [[], [], []];
  for (const s of symbols) {
    const layer = layers[s.depth];
    if (layer) {
      layer.push(s);
    }
  }

  const layerHTML = layers
    .map(
      (layer, depth) => {
        const depthClass = depthClasses[depth] ?? "";
        const symbolsHTML = layer
          .map(
            (s) =>
              `<svg class="parallax-symbol" style="left:${(s.x / 10).toFixed(2)}%;top:${(s.y / 10).toFixed(2)}%;transform:rotate(${String(s.rotation)}deg)" width="${String(s.size)}" height="${String(s.size)}" viewBox="0 0 ${String(s.size)} ${String(s.size)}"><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" fill="${s.color}" font-size="${String(s.size)}" font-family="system-ui,sans-serif" opacity="${String(s.opacity)}">${s.char}</text></svg>`
          )
          .join("");
        return `<div class="parallax-layer ${depthClass}">${symbolsHTML}</div>`;
      }
    )
    .join("");

  return `<div class="parallax" aria-hidden="true">${layerHTML}</div>`;
}
