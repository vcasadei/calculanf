/**
 * Cloudflare Worker `calculanf-paginas`, in front of the pages with ad spaces (change
 * add-monetization, design decision 4). It rewrites the page only for visitors who accepted ads
 * and logs nothing. Any failure serves the original page, whose policy blocks the ad network.
 */
import { SITE } from '../src/lib/anuncios.ts';
import { deveTrocar, novoNonce, trocarPolitica } from './lib/paginas.ts';

type PedidoCloudflare = Request & { cf?: { country?: string } };

/** The Worker's request handler. */
export default {
  /**
   * Serves a page, rewritten when the visitor accepted ads.
   * @param request - The request, with Cloudflare's country.
   * @param _env - Unused.
   * @param ctx - Lets an exception fall back to the original page.
   * @returns The page.
   */
  async fetch(request: PedidoCloudflare, _env: unknown, ctx: { passThroughOnException(): void }): Promise<Response> {
    ctx.passThroughOnException();
    const trocar = deveTrocar({
      ligados: SITE.ligados, metodo: request.method, caminho: new URL(request.url).pathname,
      cookies: request.headers.get('Cookie') ?? '', pais: request.cf?.country ?? null,
    });
    if (!trocar) return fetch(request);
    // Without these, the origin could answer "not modified" and the browser would reuse the page with the other policy.
    const pedido = new Request(request);
    pedido.headers.delete('If-None-Match');
    pedido.headers.delete('If-Modified-Since');
    const resposta = await fetch(pedido);
    if (resposta.status !== 200 || !(resposta.headers.get('Content-Type') ?? '').startsWith('text/html')) return resposta;
    const original = resposta.clone();
    const html = trocarPolitica(await resposta.text(), novoNonce());
    if (html === null) return original;
    const headers = new Headers(resposta.headers);
    for (const h of ['Content-Length', 'Content-Encoding', 'ETag', 'Last-Modified']) headers.delete(h);
    headers.set('Cache-Control', 'private, no-store');
    return new Response(html, { status: 200, headers });
  },
};
