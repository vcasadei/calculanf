import { describe, expect, it } from 'vitest';
import { generateParallaxSymbols, renderParallaxHTML } from './parallax.ts';

describe('parallax symbols', () => {
  it('are the same for the same seed and differ for another seed', () => {
    expect(generateParallaxSymbols(7)).toEqual(generateParallaxSymbols(7));
    expect(generateParallaxSymbols(7)).not.toEqual(generateParallaxSymbols(8));
  });

  it('use the three depth layers and render one element per symbol', () => {
    const simbolos = generateParallaxSymbols();
    expect(new Set(simbolos.map((s) => s.depth))).toEqual(new Set([0, 1, 2]));
    const html = renderParallaxHTML(simbolos);
    for (const s of simbolos) expect(html).toContain(s.color);
  });
});

describe('parallax placement', () => {
  it('places every symbol inside the viewport (left and top between 0% and 100%)', () => {
    const html = renderParallaxHTML(generateParallaxSymbols());
    const posicoes = [...html.matchAll(/(?:left|top):([\d.]+)%/g)].map((m) => Number.parseFloat(m[1] ?? 'NaN'));
    expect(posicoes.length).toBeGreaterThan(0);
    for (const p of posicoes) expect(p >= 0 && p <= 100).toBe(true);
  });
});
