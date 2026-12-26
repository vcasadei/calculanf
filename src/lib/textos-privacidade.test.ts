import { describe, expect, it } from 'vitest';
import { FRASES_SEM_ANUNCIOS, promessas } from './textos-privacidade.ts';

describe('privacy promises', () => {
  it('with ads, none says that nothing leaves the browser or that no data is collected', () => {
    for (const [onde, texto] of Object.entries(promessas(true))) expect(texto, onde).not.toMatch(FRASES_SEM_ANUNCIOS);
  });
  it('without ads, none mentions ads or Google', () => {
    for (const [onde, texto] of Object.entries(promessas(false))) expect(texto, onde).not.toMatch(/anúncio|Google/);
  });
});
