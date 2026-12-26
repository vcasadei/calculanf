/**
 * The page rewriting of the `calculanf-paginas` Worker (change add-monetization, design decision
 * 4): visitors who accepted ads receive the strict policy Google supports; everyone else receives
 * the page untouched. No network here, so everything is tested.
 */
import { lerEscolha, paisPermitido, posicoesDaPagina } from '../../src/lib/anuncios.ts';

/** What decides whether a page is rewritten. */
export interface Pedido {
  /** Whether ads are live. */
  ligados: boolean;
  metodo: string;
  caminho: string;
  /** The `Cookie` header. */
  cookies: string;
  /** Country from Cloudflare, or `null` when unknown. */
  pais: string | null;
}

/**
 * Whether this visitor receives the page with the ads policy.
 * @param p - The request.
 * @returns True only with ads live, on a page with ad spaces, for a visitor of an allowed country who accepted.
 */
export function deveTrocar(p: Pedido): boolean {
  if (!p.ligados || p.metodo !== 'GET' || posicoesDaPagina(p.caminho).length === 0) return false;
  const escolha = lerEscolha(p.cookies);
  return escolha !== null && escolha !== 'recusado' && paisPermitido(p.pais);
}

/**
 * The policy Google supports for AdSense (support.google.com/adsense/answer/16283098), plus the
 * restrictions of the site that do not affect ads. It does not limit connections, images or frames.
 * @param nonce - The response's nonce.
 * @returns The policy.
 */
export function politicaDeAnuncios(nonce: string): string {
  return [
    `script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-inline' 'unsafe-eval' https: http:`,
    "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'self'",
  ].join(';');
}

const META = /<meta http-equiv="content-security-policy" content="[^"]*"\s*\/?>/gi;

/**
 * Swaps the page's policy and adds the nonce to every script.
 * @param html - The page.
 * @param nonce - The response's nonce.
 * @returns The new page, or `null` when it does not have exactly one policy: then it must go untouched.
 */
export function trocarPolitica(html: string, nonce: string): string | null {
  if ([...html.matchAll(META)].length !== 1) return null;
  // Whole elements are matched, so a "<script" inside a script's text is left alone.
  return html
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_t, atributos: string, corpo: string) => `<script nonce="${nonce}"${atributos}>${corpo}</script>`)
    .replace(META, () => `<meta http-equiv="content-security-policy" content="${politicaDeAnuncios(nonce)}">`);
}

/**
 * A new random nonce.
 * @returns 128 random bits in base64.
 */
export function novoNonce(): string {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}
