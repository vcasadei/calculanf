/**
 * Background of serif symbols (docs/brand/guia.md, "Fundo parallax"): R$, %, §, ¢, ½, ‰, №, =,
 * ÷ and ×, alternating roman and italic, in the pastels and the lime, in three depths. The front
 * layer has small, sharp symbols; the back layer large, blurred ones. Each layer scrolls at its
 * own speed (see `src/components/parallax-scroll.ts`) and stays still with reduced motion.
 *
 * The set is deterministic for a seed, so the static HTML is the same on every build.
 */

/** One symbol of the background. */
export interface ParallaxSymbol {
  /** The character(s) drawn. */
  char: string;
  /** Hex color: a pastel or the lime. */
  color: string;
  /** Font size in px. */
  size: number;
  /** Left position, in % of the viewport width (0–100). */
  x: number;
  /** Top position, in % of the viewport height (0–100). */
  y: number;
  /** Rotation in degrees (−18 to 18). */
  rotation: number;
  /** 0 = back (large, blurred, slow), 1 = middle, 2 = front (small, sharp, fast). */
  depth: 0 | 1 | 2;
  /** Blur in px. */
  blur: number;
  /** Italic or roman. */
  italic: boolean;
}

const CORES = ['#FFC9B5', '#CDBEF0', '#9FC4F5', '#FFE98A', '#B7EBD2', '#D4FF3A'] as const;
const SIMBOLOS = ['R$', '%', '§', '¢', '½', '‰', '№', '=', '÷', '×'] as const;

/** Per depth: how many symbols, base size (px), size spread and blur (px), from the v2 board. */
const CAMADAS = [
  { quantos: 6, tamanho: 240, variacao: 40, desfoque: 11 },
  { quantos: 8, tamanho: 110, variacao: 30, desfoque: 3 },
  { quantos: 12, tamanho: 44, variacao: 20, desfoque: 0 },
] as const;

/** Speed of each layer relative to the page scroll (back is slowest). */
export const VELOCIDADES = [0.06, 0.14, 0.28] as const;

/** xorshift32 PRNG, so the layout is the same on every build. */
function sorteador(semente: number): () => number {
  let s = semente >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 0x1_0000_0000;
  };
}

/**
 * Generates the symbols of the background.
 * @param semente - Integer seed. Default: 42.
 * @returns The symbols, back layer first.
 */
export function generateParallaxSymbols(semente = 42): ParallaxSymbol[] {
  const r = sorteador(semente);
  const simbolos: ParallaxSymbol[] = [];
  let n = 0;
  CAMADAS.forEach((camada, depth) => {
    for (let i = 0; i < camada.quantos; i++, n++) {
      simbolos.push({
        char: SIMBOLOS[Math.floor(r() * SIMBOLOS.length)] ?? 'R$',
        color: CORES[Math.floor(r() * CORES.length)] ?? CORES[0],
        size: Math.round(camada.tamanho + r() * camada.variacao),
        x: Math.round(r() * 1000) / 10,
        y: Math.round(r() * 1000) / 10,
        rotation: Math.round((r() - 0.5) * 36),
        depth: depth as 0 | 1 | 2,
        blur: camada.desfoque,
        italic: n % 2 === 1,
      });
    }
  });
  return simbolos;
}

function simboloHTML(s: ParallaxSymbol, deslocamento: number): string {
  const estilo = [
    `left:${s.x.toFixed(1)}%`,
    `top:${(s.y / 2 + deslocamento).toFixed(2)}%`,
    `font-size:${String(s.size)}px`,
    `color:${s.color}`,
    `transform:translate(-50%,-50%) rotate(${String(s.rotation)}deg)`,
    s.blur ? `filter:blur(${String(s.blur)}px)` : '',
    s.italic ? 'font-style:italic' : '',
  ].filter(Boolean).join(';');
  return `<span class="parallax-symbol" style="${estilo}">${s.char}</span>`;
}

/**
 * Renders the background as static HTML. Each layer is two viewports tall and holds its
 * symbols twice (top and bottom half), so scrolling can wrap it around without a seam.
 * @param symbols - The symbols from {@link generateParallaxSymbols}.
 * @returns The HTML of the `.parallax` container.
 */
export function renderParallaxHTML(symbols: ParallaxSymbol[]): string {
  const nomes = ['far', 'mid', 'near'] as const;
  const camadas = nomes.map((nome, depth) => {
    const daCamada = symbols.filter((s) => s.depth === depth);
    const html = [0, 50].map((d) => daCamada.map((s) => simboloHTML(s, d)).join('')).join('');
    return `<div class="parallax-layer parallax-layer--${nome}" data-velocidade="${String(VELOCIDADES[depth])}">${html}</div>`;
  });
  return `<div class="parallax" aria-hidden="true">${camadas.join('')}</div>`;
}
