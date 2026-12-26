import { describe, expect, it } from 'vitest';
import { deveTrocar, novoNonce, politicaDeAnuncios, trocarPolitica, type Pedido } from './paginas.ts';

const ACEITO: Pedido = { ligados: true, metodo: 'GET', caminho: '/simulador-pme/', cookies: 'a=1; calculanf-anuncios=personalizados', pais: 'BR' };

describe('who receives the ads policy', () => {
  it('a visitor from Brazil who accepted, on a page with ad spaces', () => {
    expect(deveTrocar(ACEITO)).toBe(true);
    expect(deveTrocar({ ...ACEITO, cookies: 'calculanf-anuncios=nao-personalizados' })).toBe(true);
  });
  const NEGADOS: [string, Partial<Pedido>][] = [
    ['ads are off', { ligados: false }],
    ['the visitor refused', { cookies: 'calculanf-anuncios=recusado' }],
    ['there is no choice yet', { cookies: '' }],
    ['the cookie is invalid', { cookies: 'calculanf-anuncios=1' }],
    ['the visitor is in Europe', { pais: 'PT' }],
    ['the country is unknown', { pais: null }],
    ['the page has no ad space', { caminho: '/contato/' }],
    ['it is not a page view', { metodo: 'POST' }],
  ];
  for (const [quando, mudanca] of NEGADOS) it(`not when ${quando}`, () => { expect(deveTrocar({ ...ACEITO, ...mudanca })).toBe(false); });
});

describe('the rewritten page', () => {
  const PAGINA = `<head><meta http-equiv="content-security-policy" content="default-src 'self';script-src 'self' 'sha256-abc='"><script>var a = "<script>";</script><script type="module" src="/_astro/a.js"></script></head><p data-x="&lt;script&gt;">texto</p>`;

  it('has the strict policy and the nonce on every script, and nothing else changes', () => {
    expect(trocarPolitica(PAGINA, 'N')).toBe(
      `<head><meta http-equiv="content-security-policy" content="${politicaDeAnuncios('N')}"><script nonce="N">var a = "<script>";</script><script nonce="N" type="module" src="/_astro/a.js"></script></head><p data-x="&lt;script&gt;">texto</p>`);
  });
  it('goes untouched when it does not have exactly one policy', () => {
    expect(trocarPolitica('<script>a()</script>', 'N')).toBeNull();
    expect(trocarPolitica(PAGINA + PAGINA, 'N')).toBeNull();
  });
  it('has a different nonce in each response', () => {
    const nonces = new Set(Array.from({ length: 50 }, novoNonce));
    expect(nonces.size).toBe(50);
    for (const n of nonces) expect(n).toMatch(/^[A-Za-z0-9+/]{22}==$/);
  });
});
