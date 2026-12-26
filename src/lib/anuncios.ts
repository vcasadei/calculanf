/**
 * Rules of the ads (change add-monetization, design decision 1): where they may appear and their
 * sizes. No browser or build access here: the pages Worker and the tests import it too. The switch of each build is in `anuncios-estado.ts`.
 */

/** Whether ads are live on the site. Turned on only after the AdSense approval (task 8.2). */
export const SITE: { readonly ligados: boolean } = { ligados: false };

/** Where in the page an ad goes: near the top, between two sections of a long guide, at the end. */
export type Posicao = 'topo' | 'meio' | 'fim';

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
