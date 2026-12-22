import { describe, expect, it } from 'vitest';
import { generateParallaxSymbols, renderParallaxHTML } from './parallax.ts';

describe('generateParallaxSymbols', () => {
  const s = generateParallaxSymbols();

  it('is deterministic for a seed and changes with it', () => {
    expect(generateParallaxSymbols(42)).toEqual(s);
    expect(generateParallaxSymbols(7)).not.toEqual(s);
  });

  it('has three depths: large and blurred at the back, small and sharp at the front', () => {
    const fundo = s.filter((x) => x.depth === 0);
    const frente = s.filter((x) => x.depth === 2);
    expect(Math.min(...fundo.map((x) => x.size))).toBeGreaterThan(Math.max(...frente.map((x) => x.size)));
    expect(fundo.every((x) => x.blur > 0)).toBe(true);
    expect(frente.every((x) => x.blur === 0)).toBe(true);
  });

  it('alternates roman and italic and uses the lime', () => {
    expect(new Set(s.map((x) => x.italic))).toEqual(new Set([true, false]));
    expect(s.some((x) => x.color === '#D4FF3A')).toBe(true);
  });

  it('keeps every symbol inside the viewport', () => {
    for (const x of s) {
      expect(x.x >= 0 && x.x <= 100 && x.y >= 0 && x.y <= 100).toBe(true);
    }
  });
});

describe('renderParallaxHTML', () => {
  const html = renderParallaxHTML(generateParallaxSymbols());

  it('renders three layers with their speed, hidden from assistive technology', () => {
    expect(html).toContain('aria-hidden="true"');
    expect(html.match(/class="parallax-layer /g)).toHaveLength(3);
    expect(html).toMatch(/data-velocidade="0\.\d+"/);
  });

  it('repeats each symbol in the lower half so the layer can wrap', () => {
    const n = generateParallaxSymbols().length;
    expect(html.match(/class="parallax-symbol"/g)).toHaveLength(n * 2);
    const topos = [...html.matchAll(/top:([\d.]+)%/g)].map((m) => Number.parseFloat(m[1] ?? 'NaN'));
    expect(Math.max(...topos)).toBeLessThanOrEqual(100);
    expect(topos.some((t) => t >= 50)).toBe(true);
  });
});
