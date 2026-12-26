import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  apagarCookiesDeAnuncio, cookieDaEscolha, lerEscolha, medidaDoAnuncio, paisDoTrace, paisPermitido, partirGuia, posicoesDaPagina,
} from './anuncios.ts';
import { ADSENSE, ANUNCIOS_ATIVOS, EDITOR_ADSENSE } from './anuncios-estado.ts';

describe('where ads may appear', () => {
  it('two on the home page and the calculators, with or without the final slash', () => {
    for (const p of ['/', '/comparativo', '/simulador-pme/', '/simulador-empresa', '/calculadora-itens/']) expect(posicoesDaPagina(p)).toEqual(['topo', 'fim']);
  });
  it('guides, glossary and "Como calculamos"', () => {
    expect(posicoesDaPagina('/guia/reforma-tributaria/')).toEqual(['meio', 'fim']);
    for (const p of ['/glossario/', '/glossario/cbs', '/como-calculamos']) expect(posicoesDaPagina(p)).toEqual(['fim']);
  });
  it('none on contact, institutional, legal, assistant and unknown pages', () => {
    for (const p of ['/contato/', '/sobre', '/termos', '/privacidade', '/cookies', '/licencas', '/apoie', '/assistente', '/guias', '/404', '/404.html', '/outra/']) expect(posicoesDaPagina(p)).toEqual([]);
  });
});

describe('the ad inside a long guide', () => {
  const secao = (n: number, palavras: number): string => `<h2 id="s${String(n)}">Título</h2><p>${'palavra '.repeat(palavras)}</p>`;
  it('goes before the section nearest the middle, and loses no text', () => {
    const html = secao(1, 200) + secao(2, 200) + secao(3, 200) + secao(4, 200);
    const [antes, depois] = partirGuia(html);
    expect(depois?.startsWith('<h2 id="s3">')).toBe(true);
    expect(antes + (depois ?? '')).toBe(html);
  });
  it('is absent from short guides and from guides with one section', () => {
    expect(partirGuia(secao(1, 100) + secao(2, 100))[1]).toBeNull();
    expect(partirGuia(secao(1, 900))[1]).toBeNull();
  });
});

describe('the choice', () => {
  it('is read among other cookies', () => {
    expect(lerEscolha('a=1; calculanf-anuncios=nao-personalizados; b=2')).toBe('nao-personalizados');
  });
  it('is null when absent, unknown or from a cookie with a similar name', () => {
    for (const c of ['', 'calculanf-anuncios=sim', 'calculanf-anuncios=', 'x-calculanf-anuncios=personalizados']) expect(lerEscolha(c)).toBeNull();
  });
  it('is kept for 6 months, only on HTTPS on the live site', () => {
    expect(cookieDaEscolha('recusado', true)).toBe('calculanf-anuncios=recusado; Path=/; Max-Age=15552000; SameSite=Lax; Secure');
    expect(cookieDaEscolha('recusado', false)).not.toContain('Secure');
  });
  it('withdrawing removes the ad cookies of the domain and of the host', () => {
    const textos = apagarCookiesDeAnuncio('www.calculanf.com.br');
    expect(textos).toContain('__gads=; Path=/; Max-Age=0');
    expect(textos).toContain('__gads=; Path=/; Max-Age=0; Domain=.calculanf.com.br');
  });
});

describe('countries', () => {
  it('Brazil sees ads; Europe, the United Kingdom and Switzerland do not', () => {
    expect(paisPermitido('BR')).toBe(true);
    for (const p of ['PT', 'DE', 'NO', 'GB', 'CH', 'GF']) expect(paisPermitido(p)).toBe(false);
  });
  it('an unknown country does not', () => {
    for (const p of [null, 'XX', 'T1', '']) expect(paisPermitido(p)).toBe(false);
  });
  it('comes from the Cloudflare trace', () => {
    expect(paisDoTrace('fl=1\nip=192.0.2.1\nloc=BR\ntls=TLSv1.3\n')).toBe('BR');
    expect(paisDoTrace('<html>não encontrado</html>')).toBeNull();
  });
});

describe('sizes', () => {
  it('fit the space available', () => {
    expect(medidaDoAnuncio('topo', 1100)).toEqual({ largura: 728, altura: 90 });
    expect(medidaDoAnuncio('meio', 328.4)).toEqual({ largura: 320, altura: 100 });
    expect(medidaDoAnuncio('topo', 288)).toEqual({ largura: 288, altura: 100 });
    expect(medidaDoAnuncio('fim', 1100)).toEqual({ largura: 300, altura: 250 });
  });
});

describe('the switch', () => {
  it('ads.txt authorizes the same publisher as the pages', () => {
    expect(EDITOR_ADSENSE).toMatch(/^ca-pub-\d{16}$/);
    expect(readFileSync('public/ads.txt', 'utf8')).toBe(`google.com, ${EDITOR_ADSENSE.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
  });
  it('never turns ads on without the publisher and the ad units', () => {
    if (!ANUNCIOS_ATIVOS) return;
    expect(ADSENSE.editor).toMatch(/^ca-pub-\d{16}$/);
    for (const b of Object.values(ADSENSE.blocos)) expect(b).toMatch(/^\d+$/);
  });
});
