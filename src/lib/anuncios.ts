/**
 * Rules of the ads (change add-monetization, design decisions 1 and 2): where they may appear, the
 * visitor's choice and the countries without ads. No browser access here, so everything is tested.
 */

/** Whether ads are live on the site. Turned on only after the AdSense approval (task 8.2). */
const SITE: { ligados: boolean } = { ligados: false };

/** True on the live site when ads are on, and in the test build (`scripts/build-anuncios.ts`). */
export const ANUNCIOS_ATIVOS: boolean = SITE.ligados || import.meta.env.PUBLIC_ANUNCIOS_TESTE === 'sim';

/** Where in the page an ad goes: near the top, between two sections of a long guide, at the end. */
export type Posicao = 'topo' | 'meio' | 'fim';

/** The owner's AdSense publisher ID. Public: it is also in `public/ads.txt` and in every page. */
export const EDITOR_ADSENSE = 'ca-pub-6668472485599713';

/** The publisher and the ad unit of each position; the units are still missing (task 8.1). A fake publisher in tests. */
export const ADSENSE: Readonly<{ editor: string; blocos: Readonly<Record<Posicao, string>> }> = import.meta.env.PUBLIC_ANUNCIOS_TESTE === 'sim'
  ? { editor: 'ca-pub-0000000000000000', blocos: { topo: '1', meio: '2', fim: '3' } }
  : { editor: EDITOR_ADSENSE, blocos: { topo: '', meio: '', fim: '' } };

const COM_DOIS = new Set(['/', '/comparativo/', '/simulador-pme/', '/simulador-empresa/', '/calculadora-itens/']);

/**
 * The positions a page may use. Pages not listed (contact, legal, assistant, 404) have none.
 * @param caminho - The page path, with or without the final slash.
 * @returns The positions, at most two.
 */
export function posicoesDaPagina(caminho: string): readonly Posicao[] {
  const c = caminho.endsWith('/') ? caminho : `${caminho}/`;
  if (COM_DOIS.has(c)) return ['topo', 'fim'];
  if (/^\/guia\/[^/]+\/$/.test(c)) return ['meio', 'fim'];
  if (c === '/como-calculamos/' || /^\/glossario\/([^/]+\/)?$/.test(c)) return ['fim'];
  return [];
}

/** Guides shorter than this have only the ad at the end. */
export const PALAVRAS_GUIA_LONGO = 600;

/**
 * Splits a guide before the section nearest its middle, where the ad goes.
 * @param html - The guide's HTML.
 * @returns The two parts, or the whole guide and `null` when it is short or has no second section.
 */
export function partirGuia(html: string): [string, string | null] {
  const palavras = html.replace(/<[^>]*>/g, ' ').split(/\s+/).filter((p) => p !== '').length;
  // The first heading opens the guide: no ad before its first section.
  const cortes = [...html.matchAll(/<h2[\s>]/g)].map((m) => m.index).slice(1);
  if (palavras < PALAVRAS_GUIA_LONGO || cortes.length === 0) return [html, null];
  const meio = html.length / 2;
  const corte = cortes.reduce((a, b) => (Math.abs(b - meio) < Math.abs(a - meio) ? b : a));
  return [html.slice(0, corte), html.slice(corte)];
}

/** The visitor's choice. */
export type Escolha = 'personalizados' | 'nao-personalizados' | 'recusado';

/** First-party cookie with the choice. The inline script of `AvisoAnuncios.astro` reads the same name. */
export const COOKIE_ANUNCIOS = 'calculanf-anuncios';

/** How long the choice is kept: 6 months. */
export const VALIDADE_S = 180 * 24 * 60 * 60;

/**
 * Reads the choice from the cookies.
 * @param cookies - `document.cookie` or a `Cookie` header.
 * @returns The choice, or `null` when there is none or it is not one of ours.
 */
export function lerEscolha(cookies: string): Escolha | null {
  const valor = cookies.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE_ANUNCIOS}=`))?.slice(COOKIE_ANUNCIOS.length + 1);
  return valor === 'personalizados' || valor === 'nao-personalizados' || valor === 'recusado' ? valor : null;
}

/**
 * The cookie that stores the choice.
 * @param escolha - The choice.
 * @param seguro - Whether the page is on HTTPS (false only in tests).
 * @returns The text for `document.cookie`.
 */
export function cookieDaEscolha(escolha: Escolha, seguro: boolean): string {
  return `${COOKIE_ANUNCIOS}=${escolha}; Path=/; Max-Age=${String(VALIDADE_S)}; SameSite=Lax${seguro ? '; Secure' : ''}`;
}

/** Cookies Google's ad script sets on our own domain, removed when the visitor withdraws. */
const COOKIES_DO_GOOGLE = ['__gads', '__gpi', '__gpi_optout', '__eoi'];

/**
 * The texts for `document.cookie` that remove the ad network's cookies from our domain.
 * @param dominio - The page's host name.
 * @returns One text per cookie, with and without the domain, since either may have been used.
 */
export function apagarCookiesDeAnuncio(dominio: string): string[] {
  return COOKIES_DO_GOOGLE.flatMap((c) => ['', `; Domain=.${dominio.replace(/^www\./, '')}`].map((d) => `${c}=; Path=/; Max-Age=0${d}`));
}

/** EEA (with the territories where EU law applies), United Kingdom and Switzerland. */
const SEM_ANUNCIOS = new Set((
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH AX GF GP MQ MF RE YT'
).split(' '));

/**
 * Whether visitors from a country may see ads.
 * @param pais - Two-letter code from Cloudflare, or `null` when unknown.
 * @returns False for Europe and for an unknown country (`XX`, Tor's `T1`).
 */
export function paisPermitido(pais: string | null): boolean {
  return pais !== null && /^[A-Z]{2}$/.test(pais) && pais !== 'XX' && !SEM_ANUNCIOS.has(pais);
}

/**
 * Reads the country from Cloudflare's `/cdn-cgi/trace`.
 * @param texto - The response, one `key=value` per line.
 * @returns The code, or `null`.
 */
export function paisDoTrace(texto: string): string | null {
  return /^loc=(\w{2})$/m.exec(texto)?.[1] ?? null;
}

/**
 * The size of an ad, fixed before it loads so nothing moves.
 * @param posicao - Where it goes.
 * @param largura - The width available, in pixels.
 * @returns Width and height in pixels.
 */
export function medidaDoAnuncio(posicao: Posicao, largura: number): { largura: number; altura: number } {
  if (posicao === 'fim') return { largura: Math.min(300, Math.floor(largura)), altura: 250 };
  return largura >= 728 ? { largura: 728, altura: 90 } : { largura: Math.min(320, Math.floor(largura)), altura: 100 };
}
