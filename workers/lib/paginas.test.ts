import { describe, expect, it } from 'vitest';
import { deveTrocar, novoNonce, politicaDeAnuncios, trocarPolitica, type Pedido } from './paginas.ts';

const PEDIDO: Pedido = { ligados: true, metodo: 'GET', caminho: '/simulador-pme/' };

describe('which pages receive the ads policy', () => {
  it('a page view with ad spaces', () => {
    expect(deveTrocar(PEDIDO)).toBe(true);
  });
  const NEGADOS: [string, Partial<Pedido>][] = [
    ['ads are off', { ligados: false }],
    ['the page has no ad space', { caminho: '/contato/' }],
    ['it is not a page view', { metodo: 'POST' }],
  ];
  for (const [quando, mudanca] of NEGADOS) it(`not when ${quando}`, () => { expect(deveTrocar({ ...PEDIDO, ...mudanca })).toBe(false); });
});

describe('the rewritten page', () => {
  const PAGINA = `<head><meta http-equiv="content-security-policy" content="default-src 'self';script-src 'self' 'sha256-abc='"><script>var a = "<script>";</script><script type="module" src="/_astro/a.js"></script></head><p data-x="&lt;script&gt;">texto</p>`;

  it('has the strict policy and the nonce on every script, and nothing else changes', () => {
    expect(trocarPolitica(PAGINA, 'N')).toBe(
      `<head><meta http-equiv="content-security-policy" content="${politicaDeAnuncios('N')}"><script nonce="N">var a = "<script>";</script><script nonce="N" type="module" src="/_astro/a.js"></script></head><p data-x="&lt;script&gt;">texto</p>`);
  });
  it('handles an end tag with spaces, as browsers do', () => {
    expect(trocarPolitica(`${PAGINA}<script>b()</script >`, 'N')).toContain('<script nonce="N">b()</script >');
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
