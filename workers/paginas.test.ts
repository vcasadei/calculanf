import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITE } from '../src/lib/anuncios.ts';
import paginas from './paginas.ts';

const HTML = `<meta http-equiv="content-security-policy" content="script-src 'self'"><script>a()</script>`;
const ctx = { passThroughOnException: vi.fn() };

function pedido(caminho = '/comparativo/'): Request {
  return new Request(`https://calculanf.com.br${caminho}`, { headers: { 'If-None-Match': '"x"' } });
}

/** Turns ads on and fakes the origin; returns the requests it receives. */
function origem(html = HTML, tipo = 'text/html; charset=utf-8'): Request[] {
  const recebidos: Request[] = [];
  vi.spyOn(SITE, 'ligados', 'get').mockReturnValue(true);
  vi.stubGlobal('fetch', (r: Request) => {
    recebidos.push(r);
    return Promise.resolve(new Response(html, { headers: { 'Content-Type': tipo, ETag: '"x"', 'Cache-Control': 'max-age=600' } }));
  });
  return recebidos;
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('pages Worker', () => {
  it('rewrites a page with ads, and keeps it out of every cache', async () => {
    const recebidos = origem();
    const r = await paginas.fetch(pedido(), {}, ctx);
    expect(await r.text()).toMatch(/'nonce-([^']+)'.*<script nonce="\1">/);
    expect(r.headers.get('Cache-Control')).toBe('private, no-store');
    expect(r.headers.get('ETag')).toBeNull();
    expect(recebidos[0]?.headers.get('If-None-Match')).toBeNull();
  });
  it('passes a page without ads untouched', async () => {
    const recebidos = origem();
    const p = pedido('/contato/');
    const r = await paginas.fetch(p, {}, ctx);
    expect(recebidos[0]).toBe(p);
    expect(await r.text()).toBe(HTML);
    expect(r.headers.get('Cache-Control')).toBe('max-age=600');
  });
  it('serves the original when the page has no policy or is not HTML', async () => {
    origem('<p>sem política</p>');
    expect(await (await paginas.fetch(pedido(), {}, ctx)).text()).toBe('<p>sem política</p>');
    origem(HTML, 'text/plain');
    expect(await (await paginas.fetch(pedido(), {}, ctx)).text()).toBe(HTML);
  });
});
