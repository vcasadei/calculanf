import { describe, expect, it } from 'vitest';
import { clipRasgado, folha, RASGOS, semente } from './folha.ts';

describe('semente', () => {
  it('is stable and differs between texts', () => {
    expect(semente('/glossario')).toBe(semente('/glossario'));
    expect(semente('/glossario')).not.toBe(semente('/guias'));
  });
});

describe('clipRasgado', () => {
  it.each(RASGOS)('draws a %s tear only at the bottom, at most 14px deep', (tipo) => {
    const clip = clipRasgado(tipo, 123);
    expect(clip.startsWith('polygon(0 0,100% 0,')).toBe(true);
    const fundos = [...clip.matchAll(/calc\(100% - ([\d.]+)px\)/g)].map((m) => Number.parseFloat(m[1] ?? 'NaN'));
    expect(fundos).toHaveLength(91);
    expect(fundos.every((d) => d >= 0 && d <= 14)).toBe(true);
  });

  it('gives each kind a different edge', () => {
    expect(new Set(RASGOS.map((t) => clipRasgado(t, 9))).size).toBe(RASGOS.length);
  });
});

describe('folha', () => {
  it('is the same for the same page and differs between pages', () => {
    expect(folha('/sobre')).toEqual(folha('/sobre'));
    expect(folha('/sobre').estilo).not.toBe(folha('/termos').estilo);
  });

  it('sets the texture variables and the tear', () => {
    const { estilo } = folha('/contato');
    for (const v of ['--x1', '--r1', '--p1', '--v1', '--s6', '--inclinacao', '--rasgo']) expect(estilo).toContain(`${v}:`);
  });

  it('uses every kind of tear across pages, and leaves some sheets almost smooth', () => {
    const paginas = Array.from({ length: 200 }, (_, i) => folha(`/p${String(i)}`));
    expect(new Set(paginas.map((p) => p.rasgo)).size).toBe(RASGOS.length);
    expect(paginas.some((p) => p.estilo.includes('--v1:0;'))).toBe(true);
  });
});
