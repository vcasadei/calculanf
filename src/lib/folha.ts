/**
 * Paper sheets (docs/brand/guia.md, "Cortes" and "Papel e textura"): every sheet draws, from a
 * seed, its own torn bottom edge, the place, angle and strength of its crease, its crumple and
 * where the recycled-paper specks fall. The values feed the CSS variables read by `.folha` in
 * `src/styles/papel.css`, so the texture stays behind the text.
 */

/** The six kinds of tear named in the guide. */
export const RASGOS = ['suave', 'arredondado', 'serrilhado', 'grande', 'mordida', 'inclinado'] as const;

/** One kind of tear. */
export type Rasgo = (typeof RASGOS)[number];

/** Turns a text (such as the page path) into a 32-bit seed (FNV-1a). */
export function semente(texto: string): number {
  let h = 0x811c9dc5;
  for (const c of texto) {
    h ^= c.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

function sorteador(s: number): () => number {
  let x = s >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 0x1_0000_0000;
  };
}

/** Depth (px) of the tear at position t (0–1) for each kind. Always between 0 and 14. */
function profundidade(tipo: Rasgo, t: number, r: () => number): number {
  switch (tipo) {
    case 'suave':
      return 2 + 1.6 * Math.sin(t * 9) + r() * 1.2;
    case 'arredondado':
      return 3 + 3 * Math.abs(Math.sin(t * 14));
    case 'serrilhado':
      return Math.round(t * 90) % 2 === 0 ? 1 : 5 + r() * 1.5;
    case 'grande':
      return 3 + 5 * Math.abs(Math.sin(t * 5)) + r() * 3;
    case 'mordida': {
      const centro = 0.62;
      const d = Math.abs(t - centro);
      return d < 0.07 ? 6 + 6 * Math.cos((d / 0.07) * (Math.PI / 2)) : 1.5 + r() * 1.5;
    }
    case 'inclinado':
      return 1 + t * 8 + r() * 1.5;
  }
}

/**
 * The CSS `clip-path` of a sheet torn at the bottom.
 * @param tipo - The kind of tear.
 * @param s - Seed.
 * @returns A `polygon(...)` with the top corners straight and the bottom edge torn.
 */
export function clipRasgado(tipo: Rasgo, s: number): string {
  const r = sorteador(s);
  const pontos = ['0 0', '100% 0'];
  const passos = 90;
  for (let i = passos; i >= 0; i--) {
    const t = i / passos;
    const d = Math.min(14, Math.max(0, profundidade(tipo, t, r)));
    pontos.push(`${(t * 100).toFixed(1)}% calc(100% - ${d.toFixed(1)}px)`);
  }
  return `polygon(${pontos.join(',')})`;
}

/** What a sheet needs to be drawn. */
export interface Folha {
  /** The kind of tear. */
  rasgo: Rasgo;
  /** Inline style: the clip path and the texture variables. */
  estilo: string;
}

/**
 * Draws a sheet from a seed: the tear, the crease and the crumple. One sheet in four is
 * almost smooth, as the guide asks.
 * @param texto - Anything stable that names the sheet, such as the page path.
 * @returns The kind of tear and the inline style.
 */
export function folha(texto: string): Folha {
  const s = semente(texto);
  const r = sorteador(s);
  const rasgo = RASGOS[Math.floor(r() * RASGOS.length)] ?? 'suave';
  const quaseLisa = r() < 0.25;
  const pct = (min: number, max: number): string => `${(min + r() * (max - min)).toFixed(0)}%`;
  const px = (max: number): string => `${(r() * max).toFixed(0)}px`;
  const vars: Record<string, string> = {
    '--x1': pct(10, 90), '--y1': pct(10, 90), '--w1': pct(40, 80), '--h1': pct(30, 65), '--a1': (0.3 + r() * 0.9).toFixed(2),
    '--x2': pct(10, 90), '--y2': pct(10, 90), '--w2': pct(40, 75), '--h2': pct(35, 65), '--a2': (0.4 + r() * 0.7).toFixed(2),
    '--r1': `${(r() * 180).toFixed(0)}deg`, '--p1': pct(15, 85), '--k1': `${(0.8 + r() * 3).toFixed(1)}%`, '--v1': quaseLisa ? '0' : (0.5 + r() * 0.8).toFixed(2),
    '--r2': `${(r() * 180).toFixed(0)}deg`, '--p2': pct(15, 85), '--k2': `${(0.8 + r() * 3).toFixed(1)}%`, '--v2': quaseLisa || r() < 0.4 ? '0' : (0.4 + r() * 0.6).toFixed(2),
    '--s1': `${px(200)} ${px(200)}`, '--s2': `${px(200)} ${px(200)}`, '--s3': `${px(200)} ${px(200)}`,
    '--s4': `${px(200)} ${px(200)}`, '--s5': `${px(200)} ${px(200)}`, '--s6': `${px(200)} ${px(200)}`,
    '--inclinacao': `${((r() - 0.5) * 0.8).toFixed(2)}deg`,
    '--rasgo': clipRasgado(rasgo, s),
  };
  return { rasgo, estilo: Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';') };
}
